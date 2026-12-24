/**
 * Lists every game value that differs between a git revision and the working copy. Both sides
 * use the current formulas; only entries and ruleset are read from the revision.
 *
 * Usage: pnpm run report:balance <git-ref>
 */
import { execFileSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compareCatalogues, type EntryChange } from '../src/domain/ruleset/compare.ts';
import { deriveCatalogue } from '../src/domain/ruleset/derive.ts';
import { rulesetSchema } from '../src/domain/schema/ruleset.ts';
import type { UnitEntry, WeaponEntry } from '../src/domain/types.ts';

/** Coefficients that older revisions do not have. */
const { damage } = JSON.parse(readFileSync('src/data/ruleset.json', 'utf8')) as { damage: unknown };

/** Older revisions have a single to-hit for all the towed weapons, which is the same as having no bands. */
function withTowedBands(ruleset: { toHit?: object }) {
  if (!ruleset.toHit || !('towed' in ruleset.toHit)) return ruleset;
  const { towed, ...toHit } = ruleset.toHit;
  return { ...ruleset, toHit: { ...toHit, towedBands: [], heavierTowed: towed } };
}

function loadCatalogue(root: string) {
  const read = <T>(pattern: string) =>
    globSync(pattern, { cwd: root }).map((file) => JSON.parse(readFileSync(join(root, file), 'utf8')) as T);

  const [rulesetJson] = read<object>('src/data/ruleset.json');
  if (!rulesetJson) throw new Error('That revision has no ruleset: it uses an older entry format.');
  const ruleset = rulesetSchema.parse({ damage, ...withTowedBands(rulesetJson) });
  const units = ['infantry', 'vehicles', 'towed'].flatMap((kind) => read<UnitEntry>(`src/data/${kind}/*/*.json`));
  if (units.some(({ game }) => !game)) throw new Error('That revision uses an older entry format.');
  return {
    version: ruleset.version,
    catalogue: deriveCatalogue({ units, weapons: read<WeaponEntry>('src/data/weapons/*/*.json') }, ruleset),
  };
}

function print(title: string, entries: EntryChange[]) {
  if (entries.length === 0) return;
  console.log(`\n${title}`);
  for (const { id, fields } of entries) {
    console.log(`  ${id}`);
    for (const { field, before, after } of fields) console.log(`    ${field}: ${before ?? '-'} -> ${after ?? '-'}`);
  }
}

const ref = process.argv[2];
if (!ref || ref.startsWith('-')) {
  console.error('Usage: pnpm run report:balance <git-ref>');
  process.exit(2);
}

const checkout = mkdtempSync(join(tmpdir(), 'aow-balance-'));
try {
  const archive = execFileSync('git', ['archive', ref, 'src/data'], { maxBuffer: 64 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', checkout], { input: archive });
  const before = loadCatalogue(checkout);
  const after = loadCatalogue(process.cwd());
  const { units, weapons } = compareCatalogues(before.catalogue, after.catalogue);

  console.log(`Ruleset ${before.version} (${ref}) -> ${after.version} (working copy)`);
  console.log(`${units.length} units and ${weapons.length} weapons change.`);
  print('Units', units);
  print('Weapons', weapons);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  rmSync(checkout, { recursive: true, force: true });
}
