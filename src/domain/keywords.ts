/**
 * Rule keywords of the units, such as `radio` or `transport-10`.
 */
import type { UnitKeyword } from './types.ts';

/** `transport-10` is the family `transport` with the value 10. The family names its entry in the rules. */
export function parseKeyword(keyword: UnitKeyword): { family: string; values: number[] } {
  const [family = keyword] = /^.+?(?=(-\d+)*$)/.exec(keyword) ?? [];
  return { family, values: keyword.slice(family.length).split('-').filter(Boolean).map(Number) };
}

export const keywordFamily = (keyword: UnitKeyword) => parseKeyword(keyword).family;

const COMMAND_FAMILIES = ['hq', 'section-command'];

/** Inches at which a unit has others in command: the second value of its keyword. Without it, there is no distance to show. */
export function commandRange(keywords: readonly UnitKeyword[] = []): number | undefined {
  const ranges = keywords.map(parseKeyword).flatMap(({ family, values }) => (COMMAND_FAMILIES.includes(family) && values[1] ? [values[1]] : []));
  return ranges.length > 0 ? Math.max(...ranges) : undefined;
}
