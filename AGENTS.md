# AGENTS.md

Ashes of War: public companion web app for a World War II miniatures wargame. It holds the game rules, a
wiki, a catalogue of units, weapons and companies, and an army builder. The rules are still being
designed, so rules, formulas and game values change often. See `README.md` for an overview.

## Hard constraints

- Static site only: no backend, user accounts or external services.
- User data lives only in the browser (`localStorage`). A careless schema change destroys saved armies.
- The UI is bilingual (English and Spanish).

## Commands

Use Node.js 26 (`.nvmrc`) and pnpm. Do not use npm or add a `package-lock.json`.
Pass script arguments without `--`: pnpm forwards it to the script.

```bash
pnpm install          # install dependencies
pnpm run dev          # dev server on http://localhost:5173
pnpm run lint         # ESLint
pnpm run test:run     # Vitest, single run (pnpm test starts watch mode)
pnpm exec vitest run tests/hooks/armies.migration.test.ts   # one file
pnpm run build        # type check (tsc -b) and production bundle
pnpm run update:game-data --dry-run   # list entries whose derived values are out of date
```

Lint, tests and build must pass before a change is done. Vitest does not type check; the build does.

Only run these when explicitly asked:

- `aws-deploy.sh`: empties the production bucket before uploading.
- `create-release.sh`: git-flow release; commits, merges and tags.
- `pnpm run update:game-data` without `--dry-run` or `--check`: rewrites vehicle and towed JSON files.
- `pnpm run set:unit-resilience`: resets `resilience` to 3 on every unit.

## Where things live

| Path | Contents |
| --- | --- |
| `src/App.tsx`, `src/pages` | Router and route-level views |
| `src/components/<area>` | Components grouped by feature |
| `src/hooks` | State, filters and persistence; stored-data migrations in `migrations/` |
| `src/types` | Domain types |
| `src/data` | Game data, bundled at build time |
| `src/utils/conversions.ts` | Formulas from historical to game values |
| `src/i18n/{en,es}` | UI strings (`translation.json`) and unit/weapon texts (`descriptions.json`) |
| `public/content/{rules,wiki}` | AsciiDoc content and its `index.json`, fetched at runtime |
| `tests/` | Vitest tests |

The CSV files in the root are reference sheets that the app does not read. `src/data` is the source of truth.

## Game data

One JSON file per entry, in `src/data/<kind>/<faction>/`. Faction folders use the `FactionId` values
(`german`, `soviet-union`, `united-states`...).

| Kind | Shape |
| --- | --- |
| `vehicles`, `towed` | `VehicleCatalogueEntry`: real data in `historical`, game values in `game` |
| `weapons` | `WeaponCatalogueEntry`: same split |
| `infantry` | Flat `InfantryUnit`, with no `historical`/`game` split. `InfantryUnitCatalogueEntry` exists but is not used by the data |
| `companies` | `CompanyType` |

- New files are picked up automatically, except companies, which must be added to
  `src/data/companies/index.ts`.
- Components use `allUnits` (`src/data/units`) and `allWeapons`, not the raw entries. A new `game` field
  reaches the UI only if the adapter (`vehicles/adapter.ts`, `weapons/adapter.ts`) copies it.
- JSON is not type checked. The tests in `tests/data` validate infantry, vehicles and weapons, so update
  them along with the types when the model changes. Towed weapons and companies have no such test.
- `game.movement` and `game.armor` are derived from `historical` by `conversions.ts`. All other game values
  are balanced by hand: do not invent or rebalance them; ask when one is missing.
- `reviewedAt` is the date a person last validated the entry's content. Do not bump it for mechanical edits.
- Ids start with the faction (`german-...`, `soviet-union-...`) and are the lookup key everywhere: weapon
  references, descriptions and images. File names do not always match the id.
- Saved armies store unit ids, and a unit whose id no longer exists silently stops counting towards the
  budget. Renaming a published unit id requires an entry in `src/hooks/migrations/unit-ids.ts`. Do not
  remove one without deciding what happens to existing armies.
- Weapon images are resolved from the id by `src/utils/images.ts`, which also maps weapon id prefixes to
  factions. Extend it when adding weapons for another faction.

## Saved armies

- Key `aow:armies`, managed by `src/hooks/useArmyList.ts`. An army is a flat list of nodes linked by
  `parentId`: exactly one `army` root, no cycles, and `unit` nodes never have children.
- `migrateArmiesStore` in `src/hooks/migrations/armies.ts` handles both stored data and imported
  `.aow.json` files. It silently drops invalid armies and returns an empty store for unknown versions, and
  outdated data is overwritten with the result.
- Any change to the persisted shape needs a bump of `ARMIES_SCHEMA_VERSION`, a migration from every earlier
  version, and a test. Tightening `isArmy` or `isNode` can delete armies that are valid today.

## Text and content

- Never hardcode UI text: use `t()` and add the key to both translation files.
- Unit and weapon texts go in both `descriptions.json` files, keyed by id. Read them with `getDescription`,
  which falls back to the other language.
- Rules and wiki pages are AsciiDoc. A new page needs an entry in the section's `index.json` and its
  `titleKey` in both translation files.
- Language fallback differs: rules use `files.en` when there is no `es`; wiki uses `files.es` when there is
  no `en`.
- Spanish is the reference language for the rules. Many chapters have no English version, and some English
  files listed in the index do not exist.
- Links starting with `/` inside AsciiDoc become client-side navigation (`src/utils/asciidoc.ts`,
  `useRouterLinks`).
- The HTML is injected unsanitised, so only pass content from this repository to `convertToHtml`.

## Code conventions

- TypeScript is strict, with `noUncheckedIndexedAccess`: indexed access may be `undefined`.
- Function components with a default export. Style with MUI `sx` and the tokens in `src/theme.ts`.
- Files usually start with a short block comment stating their purpose. Code and comments are in English.
- Comments that mention `AGENT.md` refer to the data structure described in this file.

## Workflow

- git-flow: work on `develop`; releases merge into `main`, which can be far behind.
- OpenSpec (`openspec/`) is used for spec-driven changes: propose, apply, archive. Use it for new features
  and for behaviour or data-model changes; small fixes and content edits don't need it.
