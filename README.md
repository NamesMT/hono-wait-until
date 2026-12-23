# hono-wait-until ![TypeScript heart icon](https://img.shields.io/badge/♡-%23007ACC.svg?logo=typescript&logoColor=white)

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![Codecov][codecov-src]][codecov-href]
[![Bundlejs][bundlejs-src]][bundlejs-href]
[![jsDocs.io][jsDocs-src]][jsDocs-href]

**hono-wait-until** provides a `waitUntil` helper + middleware that make background/async work survive after the response returns.

It **automatically falls through to the platform's native `waitUntil`** (Cloudflare, Netlify, Vercel) when available — no shim, no blocking.

On runtimes without a native `waitUntil` (Node, Bun, Deno, AWS Lambda, ...), it shims one: the middleware collects all wrapped promises and blocks until they settle before returning the response, so the platform won't kill your app with uncompleted async tasks.

The shim observes rejections as soon as you register a task. Tasks registered while earlier work settles are included in the same request. Results follow registration order.

## Usage
### Install package:
```sh
# npm
npm install hono-wait-until

# yarn
yarn add hono-wait-until

# pnpm (recommended)
pnpm install hono-wait-until
```

### Import:
```ts
import type { WaitUntilList } from 'hono-wait-until'
import {
  waitUntil, // Optional helper function instead of accessing via context
  waitUntilMiddleware,
} from 'hono-wait-until'

const app = new Hono<{ Variables: { waitUntilList: WaitUntilList } }>()
  // Preferably, use the waitUntilMiddleware as early as you can.
  .use(waitUntilMiddleware())
  .get('/context', async (c) => {
    const waitUntilList = c.get('waitUntilList')
    waitUntilList.waitUntil(sleep(300))

    return c.text(`Using waitUntil via context variable`)
  })
  .get('/helper', async (c) => {
    waitUntil(sleep(300), c)

    return c.text(`Using waitUntil via helper function`)
  })
```

If the request handler propagates an error, the middleware waits for registered work and logs task failures before rethrowing the original request error.

Otherwise, if any of the wrapped async tasks rejects, the middleware logs the errors. A response with status 400 or higher is kept. Any other response is replaced with a `500` (`Some async tasks were rejected`). To keep the response when a task fails, catch the error inside the task.

### Streaming responses

The middleware waits before it returns the response, so a task registered before `streamText()` or `stream()` delays the first byte.

A task registered inside the stream callback is too late to wait for: it runs in the background, and a failure is only logged. On AWS Lambda, `await` it inside the callback instead, or the process can freeze before it finishes.

### AWS Lambda triggers

Trigger routes of [`hono-adapter-aws-lambda`](https://github.com/NamesMT/hono-adapter-aws-lambda) run in their own app, so apply the middleware there too, before adding routes:

```ts
const triggerFactory = createTriggerFactory(app)
triggerFactory.internalApp.use(waitUntilMiddleware())
```

From version 3 of the adapter, a failed task rejects the invocation, so AWS retries the whole event even if the route itself succeeded. Make both idempotent, or catch the error inside the task to accept it.

### Native `waitUntil` fallthrough

Both `waitUntil()` and `waitUntilMiddleware()` look for a native `waitUntil` in this order:

1. `c.executionCtx`: Cloudflare Workers and Pages, or any server that passes an execution context as the third argument of `app.fetch`.
2. `c.env.context`: Netlify, with `handle` from `@hono/netlify`.
3. Vercel's request context, the one `waitUntil` from `@vercel/functions` uses.

When there is one:

- `waitUntil()` works **without** the middleware.
- The middleware does not block, since the runtime already keeps execution alive and reports errors itself. `c.get('waitUntilList').waitUntil()` calls the native one.

On runtimes without native `waitUntil` (Node, Bun, Deno, AWS Lambda, ...), the middleware must be applied and will block until every wrapped task settles.

## Options

### `continueWithoutSettled`

Pass `{ continueWithoutSettled: true }` to `waitUntilMiddleware` to respond immediately without blocking until all async tasks settle. Failed tasks are logged and do not change the response.

Use it on a server that keeps running after the response, such as Node, Bun or Deno. Tasks still running when the process exits are lost. Do not use it on AWS Lambda, which freezes the process once the invocation ends:

```ts
app.use(waitUntilMiddleware({ continueWithoutSettled: true }))
```

## Releasing

Run `pnpm install` before checking a version locally. Use a higher SemVer without a leading `v` or build metadata. For example, `1.0.0-rc.10` follows `1.0.0-rc.2`.

Prereleases are marked on GitHub and published to npm under `next`, leaving `latest` unchanged.

If npm publication fails after the GitHub release, check npm for the exact version and any pending approvals. Once you confirm the upload failed, dispatch **Release** on `main` with the same version and **publish-only**. Select **dry-run** as well to check the retry without uploading. Only the release workflow and repository URL may differ from the tag.

Releases are version-first and dispatched by hand: one workflow run does the whole release,
so a `git push` on its own never publishes anything.

1. Go to **Actions → Release → Run workflow** and give it the version to ship, e.g. `2.2.0`.
2. [`.github/workflows/release.yml`](.github/workflows/release.yml) verifies the version,
   lints/type-checks/tests, then lets [changelogen](https://github.com/unjs/changelogen) write
   the changelog, bump `package.json`, commit and tag `v<version>`. It pushes that commit and
   tag, creates the GitHub release, and publishes to npm with a short-lived
   [OIDC](https://docs.npmjs.com/generating-provenance-statements) token and `--provenance`.

Tick **dry-run** to do everything up to the commit and stop there — nothing is written back.

Locally, `pnpm run release:check <version>` validates a version against `package.json`, and
`pnpm run release:preview` prints the changelog the next release would get.

One-time setup: publish the package once by hand (npm only offers a trusted publisher for a
package that already exists), then on npmjs.com enable **Settings → Publishing access → Trusted
Publishing** for `NamesMT/hono-wait-until` with the workflow filename `release.yml`.

## Roadmap
- [ ] Become the legendary 10000x developer

## License [![License][license-src]][license-href]
[MIT](./LICENSE) License © 2025 [NamesMT](https://github.com/NamesMT)

<!-- Badges -->

[npm-version-src]: https://img.shields.io/npm/v/hono-wait-until?labelColor=18181B&color=F0DB4F
[npm-version-href]: https://npmjs.com/package/hono-wait-until
[npm-downloads-src]: https://img.shields.io/npm/dm/hono-wait-until?labelColor=18181B&color=F0DB4F
[npm-downloads-href]: https://npmjs.com/package/hono-wait-until
[codecov-src]: https://img.shields.io/codecov/c/gh/namesmt/hono-wait-until/main?labelColor=18181B&color=F0DB4F
[codecov-href]: https://codecov.io/gh/namesmt/hono-wait-until
[license-src]: https://img.shields.io/github/license/NamesMT/hono-wait-until.svg?labelColor=18181B&color=F0DB4F
[license-href]: https://github.com/NamesMT/hono-wait-until/blob/main/LICENSE
[bundlejs-src]: https://img.shields.io/bundlejs/size/hono-wait-until?labelColor=18181B&color=F0DB4F
[bundlejs-href]: https://bundlejs.com/?q=hono-wait-until
[jsDocs-src]: https://img.shields.io/badge/Check_out-jsDocs.io---?labelColor=18181B&color=F0DB4F
[jsDocs-href]: https://www.jsdocs.io/package/hono-wait-until
