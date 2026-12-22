# Proposal

## Why

The unit tests run in a simulated browser, so routing, downloads, the keyboard and lists saved by published versions
are only checked by hand. Versions are also cut by hand: someone picks the number, and there are no release notes.

## What Changes

- Add browser tests with Playwright against the production bundle, on desktop and phone sizes, run by CI on every push.
- Create versions automatically with semantic-release when `develop` is merged into `master`: it calculates the number
  from the commits, creates the tag and publishes the notes in GitHub Releases.
- **BREAKING** (for contributors): commit messages follow Conventional Commits (`feat: ...`, `fix: ...`), checked on
  commit and in CI.
- Remove `scripts/create-release.sh`, `make release-create` and the `release/*` branches.
- Deployment does not change: it stays manual, with `make release-deploy`.

## Capabilities

### New Capabilities

- `end-to-end-tests`: which behaviour is checked in a real browser, on what, and when.
- `releases`: how a version is numbered, recorded and described, and what blocks it.

### Modified Capabilities

None. The application behaves as before.

## Impact

- New development dependencies: `@playwright/test`, `semantic-release`, `@commitlint/cli` and
  `@commitlint/config-conventional`. Nothing is added to the bundle.
- New `e2e/`, `playwright.config.ts`, `release.config.js`, `commitlint.config.js` and `.githooks/commit-msg`.
- Changes in `.github/workflows/ci.yml`, `package.json`, `Makefile`, `vite.config.ts`, `tsconfig.node.json`,
  `.gitignore`, `README.md` and `AGENTS.md`.
- `version` in `package.json` stops being the real version. Nothing in the application reads it.
