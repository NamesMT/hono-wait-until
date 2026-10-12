# AGENTS.md

`hono-wait-until` is a small ESM-only Hono helper: `waitUntil()` and `waitUntilMiddleware()`
keep background async work alive after the response returns. With a native execution-context
`waitUntil` (Cloudflare Workers, Deno, Bun, ...) `waitUntil()` calls `c.executionCtx.waitUntil`
and the middleware is a no-op; without one (Node, AWS Lambda, ...) the middleware collects the
wrapped promises and blocks until they settle. `hono` is a required peer dependency; Node >= 22.

## Docs

Where knowledge lives, and when to reach for each:

| tier | what it holds | when you use it |
| --- | --- | --- |
| `AGENTS.md` — this file | orientation and the rules that prevent defects | read every session; write when a rule is learned the hard way |
| `.agentDocs/` | depth: module rationale, traps with their causes, compatibility | read on demand, before touching that area; write when a rule needs its reasoning kept |
| `docs/` | how-to and reference for a person using this package | read when the task is user-facing; write in the same commit as the change |
| `README.md` | the first read, for a person | write alongside `docs/` |

- **One home per fact.** State the rule here, keep the reasoning in `.agentDocs/` and link it — never both.
- **A dead pointer is a bug.** If the target is gone, delete the pointer rather than leave it.
- Move depth behind a pointer once a section outgrows a screen or two; keep the rule inline.

## Commands

```sh
pnpm run lint             # eslint (@antfu/eslint-config) — it also owns formatting
pnpm run check            # lint + test:types + vitest run --coverage; the gate release.yml runs
pnpm run test             # vitest watch mode (CI=true runs it once)
pnpm run test:types       # tsc --noEmit
pnpm run build            # tsdown -> dist/index.mjs + dist/index.d.mts
pnpm run start            # NODE_ENV=dev tsx src/index.ts — no watch
pnpm run watch            # NODE_ENV=dev tsx watch src/index.ts
pnpm run dev             # alias of `pnpm run watch`
pnpm run release:check    # validate a version against package.json: `pnpm run release:check 2.2.0`
pnpm run release:preview  # print the changelog the next release would get
```

## Structure

- `src/index.ts` — the whole package: `WaitUntilList`, `waitUntilMiddleware`, `waitUntil`.
- `test/index.test.ts` — the suite; imports the entry as `#src/index.js` (a `.js` suffix on a `.ts` file).
- `.github/workflows/` — `ci.yml` (push/PR: lint, types, test) and `release.yml` (manual, below).

## Conventions

- Conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, ...) — the changelog is derived from them.
- ESLint (`@antfu/eslint-config`) owns lint and formatting — run `pnpm run lint` before claiming a change is clean.
- `package.json` points `source` at `./src/index.ts` and `main`/`module`/`types` at the `dist/` build.

## How to work here

- **Check the callers before you change anything.** Grep who uses it and which tests name it. If the
  impact is unclear, say so — do not guess.
- **Never overwrite or delete a large section you have not understood.** Read it, or say what you could
  not determine and ask.
- **Do not invent requirements.** Build what was asked; surface what else you notice and let it be
  decided.
- **Fix the class, not the instance.** A copied helper, a rule stated twice, a guard bypassed by a
  second path is one problem: one implementation, one guard. That is the work, not a follow-up to ask
  for. Stay inside the task rather than refactoring the world.
- **Verify before claiming, and say what you checked.** A passing test is not evidence it pins
  anything — **break the thing it guards and watch it fail.** If it still passes, either the test is
  decoration or a different guard is running; find out which. Where a stub cannot answer the question,
  drive the real thing.
- **Never write an identifier from memory.** A commit hash, path, line number or version must be quoted
  from the source; a plausible-looking invented one is worse than none.
- **A stated blocker is a hypothesis, not a fact.** Re-test "cannot install X" / "tool unavailable"
  before inheriting it, and never report a failure your own flag forced.
- **Report the risk with the change** — correctness, security, operational and integration; plus what
  you could not verify and every assumption you made. An unverified claim marked as such beats a
  confident one that is wrong.
- **Missing recall of this repo?** Read this file, `.agentDocs/` and `git log` before acting, then ask
  1–3 focused questions rather than guessing at intent.

## Conciseness

**Prune verbose, keep correctness** — code, comments, docs alike.

- Code: a comment only for non-obvious *intent*, never to restate the line, and never long. A block
  arguing for its own change is a commit message.
- Docs: one idea per sentence. Cut anything that would not change what a reader does.
- Delete history `git log` already holds — keep the *rule* that came out of it, not the story.
- **Never drop a caveat to save a line.** Concise means no filler, not fewer facts.

## User-facing docs

`README.md` is the only user-facing doc (no `docs/`, no media). Keep the first read short; put growing
detail behind **`<details>` spoilers**. Docs ship in the same commit as the change.

## Releasing

Version-first and manual: dispatch **Actions → Release → Run workflow** with the version; that
workflow is the only publish path, so a pushed tag publishes nothing. `dry-run` still writes
`CHANGELOG.md`, bumps `package.json` and creates the commit + tag on the runner — it only skips
push, GitHub release and npm publish. One-time trusted-publisher setup is in the README.

## Gotchas

- `ci.yml` (Node 22) runs `pnpm lint && pnpm test:types && pnpm test`, relying on `CI=true` to
  make vitest run once; `release.yml` uses Node 24 and the `pnpm run check` gate.
- `dist/` and `coverage/` are gitignored; a stale local `dist/` may exist.
- `prepublishOnly` runs the build, so `npm publish` rebuilds `dist/` itself.
- `waitUntilMiddleware({ continueWithoutSettled: true })` calls `next()` without creating the list, so on a runtime without native `waitUntil` a later `waitUntil()` throws — it is a migration aid for edge platforms, not a portable option.
- `waitUntil()` re-resolves the native execution context on every call, so it is safe without the middleware on edge runtimes.
- `waitUntil()` throws when there is no native execution context and the middleware was not applied.
- A rejected wrapped promise makes the middleware log the reasons and throw `HTTPException(500, 'Some async tasks were rejected')`, so the request fails after the response was produced.
- `WaitUntilList.waitUntilSettled()` marks the list settled and `waitUntil()` on a settled list throws `WaitUntilList is already settled`.
- `repository.url` must keep the canonical `NamesMT` casing — with `--provenance`, npm fails the publish when the URL owner does not match the GitHub owner.
