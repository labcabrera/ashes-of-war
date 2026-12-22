# Design

## Context

- CI has one job (lint, unit tests, build) on pushes to `master` and `develop` and on pull requests.
- Tags `0.1.1` and `0.1.2` exist, without a prefix. Almost no commit has a type: messages are past-tense sentences.
- The work since 0.1.2 (list modes, companies, photographs) is in commits without a type, already on GitHub.
- The Docker image copies only some files, and installs dependencies without a git repository.

## Goals / Non-Goals

**Goals:** browser checks that keep up with the catalogue by themselves, and a release that needs only a merge.

**Non-Goals:** comparing screenshots (fonts differ between machines, so they would fail for no reason), other browser
engines, accessibility audits, automatic deployment, prereleases, and showing the version in the application.

## Decisions

### 1. Browser tests live in `e2e/`, apart from Vitest
Files are `e2e/*.spec.ts`. Vitest would pick them up by name, so it is limited to `tests/`. They are type checked
through `tsconfig.node.json`, whose list accepts folders that are missing, as in the Docker image. A separate project
would fail there for having no files.

### 2. Chromium only, in two sizes
The `desktop` and `phone` projects use Chromium. Page checks run only in `desktop`: the size does not change them, and
there are about 400. Firefox and WebKit would double the time and the download; each is one more project if needed.

### 3. Addresses come from the data
The page test builds its list from `src/data` and the `index.json` files, so a new unit is covered without touching the
tests. Each worker reuses one page for a batch of addresses and reports all the failures of the batch together.

### 4. Browser tests are separate from `make check`
They need a browser download and more time. `make test-e2e` runs them locally, and CI runs them as a parallel job. The
server is `vite preview` on a port of its own, so it does not clash with `dev-serve`.

### 5. semantic-release without the npm and git plugins
Only the commit analyser, the notes generator and the GitHub plugin are used. The package is private, and writing the
version back would need automatic commits on `master` and merging them into `develop`. `version` in `package.json`
becomes `0.0.0-development` so that nobody takes it for the real one.

- `tagFormat` is `${version}`, to continue from `0.1.2`. The default, `v${version}`, would ignore the existing tags.
- A release rule maps incompatible changes to minor. Removing it is how the owner allows 1.0.0.
- Comments on issues and pull requests are off, so the token only needs `contents: write`, and only in that job.

Release Please was the alternative. It keeps an open pull request with the next version, one step more than wanted.

### 6. The release is a job of the CI workflow
It depends on the other jobs and runs only on pushes to `master`, with the full history. A separate workflow could not
depend on them as simply. Runs on `master` are not cancelled or overlapped.

### 7. Commit check with a versioned hook
`.githooks/commit-msg` runs commitlint, and the `prepare` script points `core.hooksPath` to that folder. It does nothing
where there is no git, as in the Docker build. This avoids Husky for a single hook. CI checks the commits of the push
or pull request, never older ones.

The subject starts in lower case, as the standard configuration requires: `feat: added unit search`. Changes to game
values use `feat` or `fix` with a scope, such as `fix(balance): ...`, because players notice them.

### 8. The unreleased work gets one typed commit
The commits since 0.1.2 have no type and would not appear in the notes or create a version. An empty `feat` commit
describes them for players. Rewriting history that is already on GitHub was discarded.

## Risks / Trade-offs

- [A `feat` typed as `chore` does not reach the notes] → `AGENTS.md` lists which type to use; notes can be edited on GitHub.
- [Squashing the merge into `master` loses the types] → The README says to use a merge commit.
- [A push to `master` creates a public version] → Checks must pass first, and `make release-preview` shows the version
  and the notes beforehand, without publishing.
- [Flaky browser tests block releases] → One retry in CI, reported as flaky; tests wait for content, never for fixed times.
- [Browser tests slow CI down] → They run in parallel with the other checks.

## Migration Plan

1. Add the tests and the commit check on `develop`, then the release job, which does nothing there.
2. Merge into `master` when the owner asks: it creates 0.2.0.
3. To go back, remove the release job. Tags and notes already created stay valid.
