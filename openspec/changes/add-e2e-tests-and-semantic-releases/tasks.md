# Tasks

## 1. Browser tests: setup

- [x] 1.1 Add `@playwright/test`, `playwright.config.ts` (`desktop` and `phone`, own server, trace on failure) and one test of the home page; verify it passes on both and leaves no server running
- [x] 1.2 Limit Vitest to `tests/` and include `e2e` in type checking; verify `make check` runs the same unit tests as before, a type error in `e2e` fails the build, and the Docker image still builds
- [x] 1.3 Add `test:e2e`, `make test-e2e` and `make install-browsers`, ignore and clean the reports, and document them in `README.md` and `AGENTS.md`; verify each documented command

## 2. Browser tests: coverage

- [x] 2.1 Test every page in both languages with addresses taken from the data; verify it fails, naming the address, when a translation is removed
- [x] 2.2 Test the army builder: both modes, filling a slot with the keyboard, missing units, reload, export and import; verify on both sizes
- [x] 2.3 Test saved data with fixtures of 0.1.1, of each later format and of an unknown version; verify units and quantities, and that unknown data is untouched
- [x] 2.4 Test the unit search with a shared address, the change of language and the printable list; verify on both sizes
- [x] 2.5 Run the whole suite three times in a row; verify that there are no failures or retries, and note its duration (about 30 s each on 16 cores)

## 3. Browser tests: CI

- [x] 3.1 Add the parallel `e2e` job with the browser installation and the report as an artifact on failure; verify a green run on GitHub

## 4. Commit messages

- [x] 4.1 Add commitlint, the hook and `prepare`; verify that "Added a unit" is rejected, "feat: added a unit" and merges are accepted, and `pnpm install` works without git
- [x] 4.2 Check the new commits of each push and pull request in CI; verify locally with a valid range, an invalid one and a new branch
- [x] 4.3 Document the types and their effect on the version in `AGENTS.md` and `README.md`; verify that the examples pass commitlint

## 5. Releases

- [x] 5.1 Add semantic-release and `release.config.js`; verify in a temporary clone that `feat` gives 0.2.0, `fix` 0.1.3, an incompatible change 0.2.0 and `docs` no version
- [x] 5.2 Add `make release-preview`; verify it shows the version and the notes without creating a tag
- [x] 5.3 Add the release job, only on `master` and after all the others; verify that it is skipped on `develop`
- [x] 5.4 Remove `create-release.sh`, its script and `make release-create`, set the version in `package.json` to `0.0.0-development`, and update `README.md` and `AGENTS.md`; verify that no reference to them is left
- [x] 5.5 Add the empty `feat` commit that describes the work since 0.1.2; verify that the preview gives 0.2.0 and includes it

## Workflow follow-up

- Push `develop` and merge it into `master` only when the owner asks: that creates version 0.2.0.
- Check the tag, the notes and that no branch received commits, then archive the change.
