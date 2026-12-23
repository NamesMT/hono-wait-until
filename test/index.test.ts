import type { Context, Handler } from 'hono'
import { waitUntil, WaitUntilList, waitUntilMiddleware } from '#src/index.js'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { streamText } from 'hono/streaming'
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('blocking middleware', () => {
  it.each(['context', 'helper'])('waits for tasks registered via %s', async (method) => {
    const task = Promise.withResolvers<void>()
    const app = new Hono<{ Variables: { waitUntilList: WaitUntilList } }>()
      .use(waitUntilMiddleware())
      .get('/', (c) => {
        if (method === 'context')
          c.get('waitUntilList').waitUntil(task.promise)
        else
          waitUntil(task.promise, c)
        return c.text('OK')
      })

    const received = vi.fn()
    const response = Promise.resolve(app.request('/')).then(received)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(received).not.toHaveBeenCalled()
    task.resolve()
    await response
    expect(received).toHaveBeenCalledWith(expect.objectContaining({ status: 200 }))
  })

  it('reports task failures as HTTP 500', async () => {
    const app = new Hono()
      .use(waitUntilMiddleware())
      .get('/error', (c) => {
        waitUntil(Promise.reject(new Error('Sample error')), c)
        return c.text('OK')
      })
    const context = await app.request('/error')
    expect(context.status).toBe(500)
    expect(await context.text()).toBe('Some async tasks were rejected')
  })
})

describe('native waitUntil fallthrough', () => {
  it('delegates to the native executionCtx.waitUntil when available', async () => {
    const nativeWaitUntil = vi.fn()
    const executionCtx = {
      waitUntil: nativeWaitUntil,
      passThroughOnException: () => {},
      props: {},
    }

    const app = new Hono()
      .use(waitUntilMiddleware())
      .get('/native', async (c) => {
        waitUntil(Promise.resolve('done'), c)
        return c.text('OK')
      })

    const res = await app.request('/native', {}, {}, executionCtx as any)

    expect(res.status).toBe(200)
    expect(await res.text()).toBe('OK')
    expect(nativeWaitUntil).toHaveBeenCalledTimes(1)
  })

  it('does not block when native waitUntil is available', async () => {
    const task = Promise.withResolvers<void>()
    const nativeWaitUntil = vi.fn()
    const executionCtx = {
      waitUntil: nativeWaitUntil,
      passThroughOnException: () => {},
      props: {},
    }

    const app = new Hono()
      .use(waitUntilMiddleware())
      .get('/native', async (c) => {
        waitUntil(task.promise, c)
        return c.text('OK')
      })

    const response = await app.request('/native', {}, {}, executionCtx as any)
    expect(response.status).toBe(200)
    expect(nativeWaitUntil).toHaveBeenCalledWith(task.promise)
    task.resolve()
  })
})

it('forwards tasks registered via context to the native waitUntil', async () => {
  const nativeWaitUntil = vi.fn()
  const task = Promise.resolve()
  const app = new Hono<{ Variables: { waitUntilList: WaitUntilList } }>()
    .use(waitUntilMiddleware())
    .get('/', (c) => {
      c.get('waitUntilList').waitUntil(task)
      return c.text('OK')
    })
  const response = await app.request('/', {}, {}, { waitUntil: nativeWaitUntil } as any)
  expect(response.status).toBe(200)
  expect(nativeWaitUntil).toHaveBeenCalledWith(task)
})

it.each(['context', 'helper'])('continueWithoutSettled responds at once and logs failures via %s', async (method) => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
  const task = Promise.withResolvers<void>()
  const app = new Hono<{ Variables: { waitUntilList: WaitUntilList } }>()
    .use(waitUntilMiddleware({ continueWithoutSettled: true }))
    .get('/', (c) => {
      if (method === 'context')
        c.get('waitUntilList').waitUntil(task.promise)
      else
        waitUntil(task.promise, c)
      return c.text('OK')
    })
  const response = await app.request('/')
  expect(response.status).toBe(200)

  const failure = new Error('late failure')
  task.reject(failure)
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(logged).toHaveBeenCalledExactlyOnceWith(failure)
  logged.mockRestore()
})

it('keeps the outer middleware usable when it is applied twice', async () => {
  const task = Promise.withResolvers<void>()
  const inner = new Hono()
    .use(waitUntilMiddleware())
    .get('/', c => c.text('OK'))
  const app = new Hono()
    .use(waitUntilMiddleware())
    .use(async (c, next) => {
      await next()
      waitUntil(task.promise, c)
    })
    .route('/', inner)

  const received = vi.fn()
  const response = Promise.resolve(app.request('/')).then(received)
  await new Promise(resolve => setTimeout(resolve, 0))
  const respondedEarly = received.mock.calls.length > 0
  task.resolve()
  await response
  expect(respondedEarly).toBe(false)
  expect(received).toHaveBeenCalledWith(expect.objectContaining({ status: 200 }))
})

describe('failed tasks and the response', () => {
  const failTask = (c: Context) => waitUntil(Promise.reject(new Error('task failed')), c)

  it.each<[number, Handler]>([
    [401, (c) => {
      failTask(c)
      throw new HTTPException(401, { message: 'original' })
    }],
    [404, (c) => {
      failTask(c)
      return c.text('original', 404)
    }],
  ])('keeps an error response with status %i', async (status, handler) => {
    const app = new Hono().use(waitUntilMiddleware()).get('/', handler)
    const response = await app.request('/')
    expect(response.status).toBe(status)
    expect(await response.text()).toBe('original')
  })

  it('drops the headers that describe the replaced body', async () => {
    const app = new Hono().use(waitUntilMiddleware()).get('/', (c) => {
      failTask(c)
      return c.body('abc', 201, { 'content-length': '3', 'content-encoding': 'gzip', 'etag': '"abc"', 'cache-control': 'public', 'last-modified': 'x', 'x-request-id': '1' })
    })
    const response = await app.request('/')
    expect(response.status).toBe(500)
    expect(Object.fromEntries(response.headers)).toEqual({ 'content-type': 'text/plain;charset=UTF-8', 'x-request-id': '1' })
  })

  it('aborts the stream of a replaced response', async () => {
    const aborted = vi.fn()
    const app = new Hono().use(waitUntilMiddleware()).get('/', (c) => {
      failTask(c)
      return streamText(c, async (stream) => {
        stream.onAbort(aborted)
        await stream.sleep(5)
      })
    })
    expect((await app.request('/')).status).toBe(500)
    expect(aborted).toHaveBeenCalledOnce()
  })

  it('reports the task failure when the replaced body is being read', async () => {
    const app = new Hono().use(waitUntilMiddleware()).get('/', (c) => {
      failTask(c)
      const response = new Response('abc', { headers: { 'x-request-id': '1' } })
      response.body!.getReader()
      return response
    }).onError((error, c) => c.text(error.message, 500))
    const response = await app.request('/')
    expect(response.status).toBe(500)
    expect(response.headers.get('x-request-id')).toBe('1')
    expect(await response.text()).toBe('Some async tasks were rejected')
  })

  // hono-adapter-aws-lambda decides from `c.error` whether to reject a trigger invocation.
  it('reports the first failure in c.error', async () => {
    const thrown = new Error('route failed')
    const errors: (Error | undefined)[] = []
    const app = new Hono()
      .use(async (c, next) => {
        await next()
        errors.push(c.error)
      })
      .use(waitUntilMiddleware())
      .get('/throws', (c) => {
        failTask(c)
        throw thrown
      })
      .get('/returns', (c) => {
        failTask(c)
        return c.text('invalid', 422)
      })
    await app.request('/throws')
    await app.request('/returns')
    expect(errors).toEqual([thrown, expect.objectContaining({ message: 'Some async tasks were rejected' })])
  })
})

it('accepts tasks from a stream callback after the response was returned', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
  const failure = new Error('late failure')
  const app = new Hono<{ Variables: { waitUntilList: WaitUntilList } }>()
    .use(waitUntilMiddleware())
    .get('/', (c) => {
      const list = c.get('waitUntilList')
      return streamText(c, async (stream) => {
        await stream.write('a')
        await stream.sleep(5)
        waitUntil(Promise.reject(failure), c)
        list.waitUntil(Promise.reject(failure))
        await stream.write('b')
      })
    })
  const response = await app.request('/')
  expect(await response.text()).toBe('ab')
  expect(logged.mock.calls).toEqual([[failure], [failure]])
  logged.mockRestore()
})

describe('platforms that pass no execution context', () => {
  const vercelContext = Symbol.for('@vercel/request-context')
  afterEach(() => {
    delete (globalThis as any)[vercelContext]
  })

  /** Keeps `this`, so an unbound call fails. */
  class PlatformContext {
    tasks: Promise<unknown>[] = []
    waitUntil(task: Promise<unknown>) {
      this.tasks.push(task)
    }
  }

  it.each(['Netlify', 'Vercel'])('uses the native waitUntil of %s without blocking', async (platform) => {
    const context = new PlatformContext()
    if (platform === 'Vercel')
      (globalThis as any)[vercelContext] = { get: () => context }
    const task = new Promise<void>(() => {})
    const app = new Hono()
      .get('/bare', (c) => {
        waitUntil(task, c)
        return c.text('OK')
      })
      .use(waitUntilMiddleware())
      .get('/', (c) => {
        waitUntil(task, c)
        return c.text('OK')
      })

    const env = platform === 'Netlify' ? { context } : undefined
    for (const path of ['/bare', '/']) {
      const response = await Promise.race([app.request(path, {}, env), new Promise<void>(resolve => setTimeout(resolve, 50))])
      expect(response).toMatchObject({ status: 200 })
    }
    expect(context.tasks).toEqual([task, task])
  })

  it.each([undefined, {}])('blocks when the Vercel request context is %s', async (context) => {
    (globalThis as any)[vercelContext] = { get: () => context }
    let finished = false
    const app = new Hono()
      .use(waitUntilMiddleware())
      .get('/', (c) => {
        waitUntil(new Promise<void>(resolve => setTimeout(resolve, 10)).then(() => {
          finished = true
        }), c)
        return c.text('OK')
      })
    expect((await app.request('/')).status).toBe(200)
    expect(finished).toBe(true)
  })
})

describe('waitUntil list', () => {
  it('observes rejections at registration even before the handler returns', async () => {
    const list = new WaitUntilList()
    const task = Promise.resolve('result')
    const then = vi.spyOn(task, 'then')
    list.waitUntil(task)
    expect(then).toHaveBeenCalledWith(expect.any(Function), expect.any(Function))
    await expect(list.waitUntilSettled()).resolves.toEqual([{ status: 'fulfilled', value: 'result' }])
  })

  it('drains new tasks once in registration order and closes the list', async () => {
    const list = new WaitUntilList()
    const first = Promise.withResolvers<number>()
    const observed = vi.spyOn(first.promise, 'then')
    list.waitUntil(first.promise)
    const result = list.waitUntilSettled()
    list.waitUntil(Promise.reject(new Error('later')))
    first.resolve(42)
    expect(await result).toEqual([
      { status: 'fulfilled', value: 42 },
      { status: 'rejected', reason: new Error('later') },
    ])
    expect(observed).toHaveBeenCalledTimes(1)
    expect(() => list.waitUntil(Promise.resolve())).toThrow('already settled')
  })
})

it('drains registered work before propagating a rethrown request error', async () => {
  const task = Promise.withResolvers<void>()
  const failure = new Error('request failed')
  const app = new Hono()
    .use(waitUntilMiddleware())
    .get('/', (c) => {
      waitUntil(task.promise, c)
      throw failure
    })
    .onError((err) => {
      throw err
    })

  const caught = vi.fn()
  const request = Promise.resolve(app.request('/')).catch(caught)
  await new Promise(resolve => setTimeout(resolve, 0))
  const failedEarly = caught.mock.calls.length > 0
  task.resolve()
  await request
  expect(failedEarly).toBe(false)
  expect(caught).toHaveBeenCalledWith(failure)
})
