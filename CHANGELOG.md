# Changelog


## v2.2.0

[compare changes](https://github.com/NamesMT/hono-wait-until/compare/v2.1.5...v2.2.0)

### 🩹 Fixes

- Drain background tasks when request errors propagate ([535e60b](https://github.com/NamesMT/hono-wait-until/commit/535e60b))
- Use the native waitUntil of Netlify and Vercel ([19bd186](https://github.com/NamesMT/hono-wait-until/commit/19bd186))
- Provide the context waitUntilList on native platforms ([431b701](https://github.com/NamesMT/hono-wait-until/commit/431b701))
- Keep waitUntil working with continueWithoutSettled on every runtime ([e1fe241](https://github.com/NamesMT/hono-wait-until/commit/e1fe241))
- Keep the outer task list open when the middleware is applied twice ([06ff56d](https://github.com/NamesMT/hono-wait-until/commit/06ff56d))
- Keep the original error response when a background task also fails ([d870645](https://github.com/NamesMT/hono-wait-until/commit/d870645))
- Discard the replaced body and its headers when a background task fails ([9cf464e](https://github.com/NamesMT/hono-wait-until/commit/9cf464e))
- Accept waitUntil calls from stream callbacks ([3d083d7](https://github.com/NamesMT/hono-wait-until/commit/3d083d7))
- Do not cache a failed response or hide why it failed ([f1fd500](https://github.com/NamesMT/hono-wait-until/commit/f1fd500))
- Keep the headers of a replaced response that is being read ([85d9913](https://github.com/NamesMT/hono-wait-until/commit/85d9913))

### 📖 Documentation

- Remove outdated notes and dead pointers ([745cfdd](https://github.com/NamesMT/hono-wait-until/commit/745cfdd))

### 🤖 CI

- Check npm provenance metadata and support guarded publish-only retries ([b49a857](https://github.com/NamesMT/hono-wait-until/commit/b49a857))
- Update Node actions and limit checkout credentials to read-only fetches ([eab76ce](https://github.com/NamesMT/hono-wait-until/commit/eab76ce))

### ❤️ Contributors

- Trung Dang ([@NamesMT](https://github.com/NamesMT))

## v2.1.5

[compare changes](https://github.com/NamesMT/hono-wait-until/compare/v2.1.4...v2.1.5)

### 🩹 Fixes

- **release:** Validate canonical versions and order prereleases with semver ([25e4b40](https://github.com/NamesMT/hono-wait-until/commit/25e4b40))
- **release:** Validate notes before pushing the commit and tag atomically ([1117ada](https://github.com/NamesMT/hono-wait-until/commit/1117ada))
- Observe task failures immediately and settle each batch once ([0ead9fe](https://github.com/NamesMT/hono-wait-until/commit/0ead9fe))
- Build distribution files for clean npm and pnpm packs ([80301d1](https://github.com/NamesMT/hono-wait-until/commit/80301d1))
- Mark GitHub prereleases and publish them to npm next ([666fa13](https://github.com/NamesMT/hono-wait-until/commit/666fa13))

### 📖 Documentation

- Add the working-method, conciseness and user-docs rules ([0554680](https://github.com/NamesMT/hono-wait-until/commit/0554680))
- Fix an invented command in AGENTS.md ([8c96dda](https://github.com/NamesMT/hono-wait-until/commit/8c96dda))
- Make the README rule a preference, not a false description ([f935ebf](https://github.com/NamesMT/hono-wait-until/commit/f935ebf))
- Add the three-tier docs convention ([e627e8a](https://github.com/NamesMT/hono-wait-until/commit/e627e8a))
- **agent:** Canonical section names and order, and the method inline ([901f5b6](https://github.com/NamesMT/hono-wait-until/commit/901f5b6))
- **agents:** Bound code-comment length, not just its topic ([c7e5895](https://github.com/NamesMT/hono-wait-until/commit/c7e5895))
- Re-baseline agent docs onto canonical blocks ([512b60f](https://github.com/NamesMT/hono-wait-until/commit/512b60f))

### 🏡 Chore

- **devcontainer:** Migrate pnpm store mount to XDG ~/.local/share/pnpm ([15d5e0f](https://github.com/NamesMT/hono-wait-until/commit/15d5e0f))

### ✅ Tests

- **release:** Distinguish invalid versions from non-increasing updates ([f8f1d4d](https://github.com/NamesMT/hono-wait-until/commit/f8f1d4d))

### ❤️ Contributors

- Trung Dang ([@NamesMT](https://github.com/NamesMT))
- Codex
- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v2.1.4

[compare changes](https://github.com/NamesMT/hono-wait-until/compare/v2.1.3...v2.1.4)

## v2.1.3

[compare changes](https://github.com/NamesMT/hono-wait-until/compare/v2.1.2...v2.1.3)

### 🩹 Fixes

- Publish npm metadata and correct repository URL casing ([9aef409](https://github.com/NamesMT/hono-wait-until/commit/9aef409))
- Publish npm metadata and correct repository URL casing ([f1cea1f](https://github.com/NamesMT/hono-wait-until/commit/f1cea1f))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v2.1.2

[compare changes](https://github.com/namesmt/hono-wait-until/compare/v2.1.1...v2.1.2)

## v2.1.1

[compare changes](https://github.com/namesmt/hono-wait-until/compare/v2.1.0...v2.1.1)

### 📖 Documentation

- Add npm metadata and document the waitUntil option gotchas ([e019682](https://github.com/namesmt/hono-wait-until/commit/e019682))

### 🏡 Chore

- **devcontainer:** Migrate from Alpine (musl) to Arch (glibc) image ([cb87caa](https://github.com/namesmt/hono-wait-until/commit/cb87caa))
- **devcontainer:** Bootstrap pnpm via corepack when missing ([c2462a4](https://github.com/namesmt/hono-wait-until/commit/c2462a4))

### ✅ Tests

- Relax flaky blocking timing assertion ([600faac](https://github.com/namesmt/hono-wait-until/commit/600faac))

### 🤖 CI

- **release:** Dispatch releases by hand and add an AGENTS.md ([7cc3c0d](https://github.com/namesmt/hono-wait-until/commit/7cc3c0d))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v2.1.0

[compare changes](https://github.com/namesmt/hono-wait-until/compare/v2.0.2...v2.1.0)

### 🚀 Enhancements

- Fall through to native waitUntil and vendor the shim ([4ad68da](https://github.com/namesmt/hono-wait-until/commit/4ad68da))

### 📖 Documentation

- Document native waitUntil fallthrough ([4f49f3f](https://github.com/namesmt/hono-wait-until/commit/4f49f3f))

### 📦 Build

- ⚠️  Migrate to tsdown and move hono to peerDependencies ([f7d31ce](https://github.com/namesmt/hono-wait-until/commit/f7d31ce))

### 🤖 CI

- Add CI workflow ([b16cf6f](https://github.com/namesmt/hono-wait-until/commit/b16cf6f))

#### ⚠️ Breaking Changes

- ⚠️  Migrate to tsdown and move hono to peerDependencies ([f7d31ce](https://github.com/namesmt/hono-wait-until/commit/f7d31ce))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v2.0.2

[compare changes](https://github.com/namesmt/hono-wait-until/compare/v2.0.1...v2.0.2)

### 🩹 Fixes

- Use relative paths (drop deprecated `baseUrl`) ([db47e77](https://github.com/namesmt/hono-wait-until/commit/db47e77))

### 📖 Documentation

- Document continueWithoutSettled option and fix JSDoc typo ([9dbfc1e](https://github.com/namesmt/hono-wait-until/commit/9dbfc1e))

### 🏡 Chore

- Migrate to pnpm 12 ([7c1da12](https://github.com/namesmt/hono-wait-until/commit/7c1da12))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v2.0.1

[compare changes](https://github.com/namesmt/hono-wait-until/compare/v2.0.0...v2.0.1)

### 🏡 Chore

- Assign found errors to `cause` ([0092a8f](https://github.com/namesmt/hono-wait-until/commit/0092a8f))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v2.0.0

[compare changes](https://github.com/namesmt/hono-wait-until/compare/v1.0.1...v2.0.0)

### 🚀 Enhancements

- ⚠️  Should throw when promises of waitUntilList is rejected ([7f37f86](https://github.com/namesmt/hono-wait-until/commit/7f37f86))

### 🏡 Chore

- Update deps ([e37b348](https://github.com/namesmt/hono-wait-until/commit/e37b348))
- Update deps ([d79e256](https://github.com/namesmt/hono-wait-until/commit/d79e256))

#### ⚠️ Breaking Changes

- ⚠️  Should throw when promises of waitUntilList is rejected ([7f37f86](https://github.com/namesmt/hono-wait-until/commit/7f37f86))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v1.0.1

[compare changes](https://github.com/namesmt/hono-wait-until/compare/v1.0.0...v1.0.1)

### 📖 Documentation

- README correction ([0642492](https://github.com/namesmt/hono-wait-until/commit/0642492))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v1.0.0


### 🏡 Chore

- Init ([009587d](https://github.com/namesmt/hono-wait-until/commit/009587d))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

