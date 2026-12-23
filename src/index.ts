import type { Context } from 'hono'
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'

type WaitUntilFn = (promise: Promise<unknown>) => void

/**
 * A self-contained `waitUntil` shim for runtimes that don't expose a native
 * execution-context `waitUntil` (Node, AWS Lambda, ...).
 *
 * It collects promises so the caller can await them before returning the response,
 * preventing the platform from killing yet-unfinished async work.
 */
export class WaitUntilList {
  private settled = false

  private promises: Promise<PromiseSettledResult<unknown>>[] = []

  /** @param onLate Receives promises added after the list has settled. */
  constructor(private readonly onLate?: WaitUntilFn) {}

  /**
   * Add a promise to the list.
   * @throws if the list has already been settled and there is no `onLate`.
   */
  waitUntil = (promise: Promise<unknown>): void => {
    if (this.settled) {
      if (this.onLate)
        return this.onLate(promise)
      throw new Error('WaitUntilList is already settled')
    }

    // A task can reject while the request handler is still running.
    this.promises.push(promise.then(
      value => ({ status: 'fulfilled' as const, value }),
      reason => ({ status: 'rejected' as const, reason }),
    ))
  }

  /**
   * Returns a promise that resolves once all added promises are settled.
   * Handles promises added while settling (mutable list).
   */
  waitUntilSettled = async (): Promise<PromiseSettledResult<unknown>[]> => {
    const results: PromiseSettledResult<unknown>[] = []
    do {
      const batch = await Promise.all(this.promises.slice(results.length))
      for (const result of batch)
        results.push(result)
    } while (results.length < this.promises.length)

    this.settled = true
    return results
  }
}

export interface waitUntilMiddlewareOptions {
  /**
   * Respond immediately without blocking until all async tasks are settled.
   * Rejections are logged and do not change the response.
   */
  continueWithoutSettled?: boolean
}

interface NativeContext { waitUntil?: unknown }

function bindWaitUntil(context: NativeContext | undefined): WaitUntilFn | undefined {
  return typeof context?.waitUntil === 'function' ? context.waitUntil.bind(context) : undefined
}

function getExecutionCtx(c: Context): NativeContext | undefined {
  try {
    return c.executionCtx
  }
  catch {
    // The getter throws when the runtime passed no execution context.
    return undefined
  }
}

/** Where `@vercel/functions` reads its own `waitUntil` from: `@hono/vercel` does not pass a context. */
const VERCEL_REQUEST_CONTEXT = Symbol.for('@vercel/request-context')

function getVercelContext(): NativeContext | undefined {
  return (globalThis as { [VERCEL_REQUEST_CONTEXT]?: { get?: () => NativeContext | undefined } })[VERCEL_REQUEST_CONTEXT]?.get?.()
}

/**
 * Resolve the platform's native `waitUntil`: Hono's execution context (Cloudflare), the
 * context `@hono/netlify` puts in `c.env`, or Vercel's request context.
 *
 * Returns `undefined` elsewhere (Node, Bun, Deno, AWS Lambda), so callers can fall back to a
 * blocking shim.
 */
function resolveNativeWaitUntil(c: Context): WaitUntilFn | undefined {
  return bindWaitUntil(getExecutionCtx(c))
    ?? bindWaitUntil(c.env?.context)
    ?? bindWaitUntil(getVercelContext())
}

/** A list for `c.get('waitUntilList')` that hands tasks over instead of collecting them. */
function forwardingList(waitUntil: WaitUntilFn): WaitUntilList {
  return Object.assign(new WaitUntilList(), { waitUntil })
}

/** Let a task finish on its own. A rejection is logged, as it would otherwise crash the process. */
function runDetached(promise: Promise<unknown>): void {
  promise.then(undefined, reason => console.error(reason))
}

/** Hono copies the headers of a replaced response to the new one, which has a different body. */
function discardResponse(c: Context): void {
  // Headers of a response whose body is being read cannot be changed.
  if (c.res.body?.locked) {
    const { headers } = c.res
    c.res = undefined
    c.res = new Response(null, { headers })
  }
  for (const name of ['cache-control', 'content-length', 'content-encoding', 'content-range', 'etag', 'last-modified'])
    c.header(name, undefined)
  c.res.body?.cancel().catch(() => {})
}

export function waitUntilMiddleware(options?: waitUntilMiddlewareOptions) {
  return createMiddleware(async (c, next) => {
    // The platform keeps execution alive for us, so there is nothing to block on.
    const nativeWaitUntil = resolveNativeWaitUntil(c)
    if (nativeWaitUntil) {
      c.set('waitUntilList', forwardingList(nativeWaitUntil))
      return await next()
    }

    if (options?.continueWithoutSettled) {
      // Inside a blocking middleware, tasks still go to its list.
      if (!c.get('waitUntilList'))
        c.set('waitUntilList', forwardingList(runDetached))
      return await next()
    }

    const outerList = c.get('waitUntilList')
    // A stream callback can register tasks after the response is returned: too late to block.
    const waitUntilList = new WaitUntilList(runDetached)
    c.set('waitUntilList', waitUntilList)

    const errorsFound: unknown[] = []
    try {
      await next()
    }
    finally {
      // Drain even when the application's error handler rethrows.
      for (const result of await waitUntilList.waitUntilSettled()) {
        if (result.status === 'rejected')
          errorsFound.push(result.reason)
      }
      if (errorsFound.length)
        console.error(errorsFound)
      // Nothing waits for this list anymore, but an outer middleware may still register tasks.
      if (outerList)
        c.set('waitUntilList', outerList)
    }

    if (errorsFound.length) {
      const failure = new HTTPException(500, { message: 'Some async tasks were rejected', cause: errorsFound })
      // The request already failed: keep its own error, which says more to the caller.
      if (c.finalized && c.res.status >= 400) {
        c.error ??= failure
        return
      }
      if (c.finalized)
        discardResponse(c)
      throw failure
    }
  })
}

export function waitUntil(promise: Promise<any>, c: Context) {
  // Prefer the platform's native `waitUntil` when available, regardless of whether the
  // middleware is applied, so usage is portable across edge and serverless runtimes.
  const nativeWaitUntil = resolveNativeWaitUntil(c)
  if (nativeWaitUntil) {
    nativeWaitUntil(promise)
    return
  }

  const waitUntilList = c.get('waitUntilList') as WaitUntilList | undefined
  if (!waitUntilList)
    throw new Error('waitUntilList not found in context: ensure `waitUntilMiddleware` is applied, or run on a platform with native `waitUntil`')

  waitUntilList.waitUntil(promise)
}
