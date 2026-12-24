import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { availableKeywords } from '../../src/hooks/useUnitData';
import i18n from '../../src/i18n';
import { convertToHtml, ruleOf } from '../../src/utils/asciidoc';

/** Known to be pending. Writing one does not fail; a keyword that is not here needs its entry in the rules. */
import { MOUNT_KEYWORDS } from '../../src/domain/schema/values';

const used = [...availableKeywords, ...MOUNT_KEYWORDS];

const PENDING = ['air-support', 'anti-air', 'explosives', 'half-track', 'indirect-fire', 'medic', 'open-topped', 'sniper'];

const chapter = convertToHtml(readFileSync('public/content/rules/es/keywords.adoc', 'utf8'), i18n.t);

it('has the rule of every keyword of the catalogue, except the pending ones', () => {
  const missing = used.filter((family) => !ruleOf(chapter, family)?.html);
  expect(missing.filter((family) => !PENDING.includes(family))).toEqual([]);
});

it('names every keyword in both languages', () => {
  const unnamed = used.filter((family) =>
    ['en', 'es'].some((lng) => !i18n.exists(`units.keywords.${family}`, { lng, fallbackLng: [] })));
  expect(unnamed).toEqual([]);
});

it('leads to entries that exist from the links between rules', () => {
  const links = Array.from(chapter.matchAll(/href="#([^"]+)"/g), ([, id]) => id!);
  expect(links.length).toBeGreaterThan(0);
  expect(links.filter((id) => !ruleOf(chapter, id))).toEqual([]);
});
