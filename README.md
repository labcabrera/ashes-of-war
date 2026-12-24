# Ashes of War

Ashes of War is a frontend-only companion application for a World War II tabletop wargame system.
It provides a searchable rules reference, a curated catalogue of historical units and weapons, an army builder for composing force lists directly in the browser, maps with configurable terrain, and battles between two lists on the same screen.

The application is deployed at <https://aow.labcabrera.com/>

## Project Goals

The project is designed as a lightweight, self-contained tool for players who need quick access to game data during list building and play.
It does not require a backend, user accounts, or external APIs.
All user-created army data is stored locally in the browser.

Core capabilities include:

- Browse unit profiles, movement, armour, thresholds, weapons, and descriptions.
- Browse weapon profiles and see which units carry each weapon.
- Build and persist army lists using browser local storage.
- Use the application in English or Spanish.
- Deploy as a static single-page application.

## Tech Stack

- React 18
- TypeScript
- Vite
- Material UI
- React Router
- react-i18next
- Vitest

## Local Development

Requirements: Node.js 26 (`nvm use` reads `.nvmrc`) and [pnpm](https://pnpm.io/installation).

Install dependencies:

```bash
pnpm install
```

Start the development server:

```bash
pnpm run dev
```

The local application is served by Vite, usually at:

```text
http://localhost:5173
```

The `Makefile` wraps these and the other usual commands: `make help` lists them.

To run the production bundle in Docker, without Node.js or pnpm:

```bash
make compose-up     # http://localhost:8090
make compose-down
```

`compose.yaml` defines a single service, in the `application` profile. To use another port, copy `.env.example` to `.env`
and change `APP_WEB_PORT`. Docker is only for local use: the application is deployed as static files.

## Quality Checks

`make check` runs the three checks below, and `make -j3 check` runs them at once.

Run the test suite:

```bash
pnpm run test:run
```

Run ESLint:

```bash
pnpm run lint
```

Build the production bundle:

```bash
pnpm run build
```

### Browser tests

Playwright opens the production bundle in Chromium, on desktop and phone sizes. The tests are in `e2e/`, and are not
part of `make check`.

```bash
make install-browsers   # once, and after updating Playwright
make test-e2e
pnpm run test:e2e e2e/armies.spec.ts --project phone   # one file, one size
pnpm exec playwright show-report
```

## Commit Messages

Messages follow [Conventional Commits](https://www.conventionalcommits.org), in English and starting in lower case.
A git hook that `pnpm install` sets up checks them, and so does CI. The type decides the next version:

| Type | Use it for | Version |
| --- | --- | --- |
| `feat` | Something new for players: features, units, rules | Minor: 0.2.0 → 0.3.0 |
| `fix`, `perf`, `revert` | Corrections, also of data and texts | Patch: 0.2.0 → 0.2.1 |
| `docs`, `test`, `ci`, `build`, `refactor`, `style`, `chore` | What players do not notice | None |

Add `!` for incompatible changes, such as `feat!: changed the format of exported lists`: they raise the minor number
until 1.0.0. A scope is optional: `fix(balance): lowered the cost of the Tiger I`.

## Releases

Merging `develop` into `master` creates the version. If every check passes, GitHub Actions calculates the number from
the commits, creates the tag and publishes the notes in GitHub Releases. Nothing else needs changing: `version` in
`package.json` is not the real one.

```bash
make release-preview                       # version and notes that the merge would create
git switch master && git merge --no-ff develop
git push origin master
```

Use a merge commit: squashing loses the types of the commits. A new version does not change the published site;
`make release-deploy` does.

## Game Data and Balance

Each catalogue entry under `src/data` keeps its historical data (`historical`) apart from the game values set
by hand (`game`). Everything else is calculated when the application loads, using the coefficients in
`src/data/ruleset.json` and the formulas in `src/domain/ruleset`. No calculated value is stored.

- To correct a fact, edit `historical` and cite its source.
- To change the balance, edit the ruleset and raise its `version`.
- To make an exception for one entry, add it to `overrides` with a reason:

  ```json
  "overrides": { "cost": { "value": 68, "reason": "Playtest of January 2027" } }
  ```

To try out coefficients, open the balance lab (`/balance`, linked in the footer). It shows every value that would
change, and nothing is published. To adopt a draft:

1. Raise its version on the page and export it.
2. Replace `src/data/ruleset.json` with the exported file.
3. Follow the steps below to review and accept the new values.

List every game value that changes with respect to a git revision before committing:

```bash
pnpm run report:balance HEAD
```

The tests validate all the data and compare the resulting values with `tests/fixtures/catalogue-values.txt`.
After reviewing the changes, accept them with:

```bash
pnpm run test:run -u
```

### Companies

A company type (`src/data/companies/<faction>/`) is made of groups and slots, mandatory up to `min` and optional up to
`max`. A slot does not list units: it says which roles or types it accepts, and any unit of the faction that has them fits.

- To make a new unit available to companies, give it its `roles`. No company needs to change.
- `tests/fixtures/company-slots.txt` lists the units that fit each slot. Update it with `pnpm run test:run -u` and review
  the diff.
- Company names and slot names are in both `translation.json` files, under `companies.catalogue`.

## Architecture Notes

[`docs/`](docs/README.md) explains the architecture, the design of the balance and the computer opponent.

Ashes of War is intentionally frontend-only.
Static game data lives in JSON files under `src/data`, game logic and domain types live under `src/domain`, and route-level views live under `src/pages`.

The army builder persists user-created lists through browser local storage, keeping the application deployable as static assets without server infrastructure.
