import { expect, it } from 'vitest';
import { commandRange, parseKeyword } from '../../src/domain/keywords';
import i18n from '../../src/i18n';
import { formatUnitKeyword } from '../../src/utils/unitKeywords';

it.each([
  ['radio', 'radio', [], 'Radio'],
  ['low-reliability', 'low-reliability', [], 'Low Reliability'],
  ['transport-10', 'transport', [10], 'Transport (10)'],
  ['hq', 'hq', [], 'HQ'],
  ['hq-2', 'hq', [2], 'HQ (2)'],
  ['hq-3-16', 'hq', [3, 16], 'HQ (3/16)'],
  ['section-command-1-6', 'section-command', [1, 6], 'Section Command (1/6)'],
])('separates %s into its family and values', async (keyword, family, values, name) => {
  await i18n.changeLanguage('en');
  expect(parseKeyword(keyword)).toEqual({ family, values });
  expect(formatUnitKeyword(keyword, i18n.t)).toBe(name);
});

it('gives the distance of a command, when its keyword has one', () => {
  expect(commandRange(['radio', 'hq-3-16'])).toBe(16);
  expect(commandRange(['section-command-8-12'])).toBe(12);
  expect(commandRange(['hq', 'transport-10'])).toBeUndefined();
  expect(commandRange()).toBeUndefined();
});
