/**
 * Names of the rule keywords of the units.
 */
import { parseKeyword } from '../domain/keywords';
import type { UnitKeyword } from '../domain/types';

type Translate = (key: string, options?: Record<string, unknown>) => string;

export function formatUnitKeyword(keyword: UnitKeyword, t: Translate): string {
  const { family, values } = parseKeyword(keyword);
  const name = t(`units.keywords.${family}`, { defaultValue: family });
  return values.length > 0 ? `${name} (${values.join('/')})` : name;
}
