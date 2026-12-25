/**
 * Diagram of a company type. A rule that is mandatory up to a point becomes two boxes.
 */
import type { TFunction } from 'i18next';
import { battleValues } from '../../data/battle';
import type { SlotCriteria } from '../../domain/schema/organisation';
import type { CompanyRule, CompanyType } from '../../domain/types';
import type { SymbolId } from '../symbols/NatoSymbol';
import type { DiagramItem } from './CompanyDiagram';

/** What an empty slot shows: the first role or type it accepts. */
export const slotSymbol = ({ roles, types }: SlotCriteria): SymbolId | undefined => roles?.[0] ?? types?.[0];

export const symbolName = (symbol: SymbolId, t: TFunction): string =>
  t([`units.roles.${symbol}`, `units.types.${symbol}`]);

/** The HQ ability of a place, with its distances. */
export const commandText = ({ command }: CompanyRule, t: TFunction): string | undefined =>
  command && t(`companies.command.${command}`, battleValues.commandRange);

export function typeDiagram(company: CompanyType, t: TFunction, rules: CompanyRule[] = company.rules): DiagramItem[] {
  return rules.flatMap((rule) => {
    const { id, min, max, accepts, children } = rule;
    const symbol = accepts && slotSymbol(accepts);
    const box = {
      title: t(`companies.catalogue.${company.id}.slots.${id}`),
      symbol,
      symbolLabel: symbol && symbolName(symbol, t),
    };
    const boxes: DiagramItem[] = [];
    if (min > 0) {
      boxes.push({
        ...box, key: `${id}-mandatory`, mandatory: true, details: [`×${min}`, commandText(rule, t)].filter(Boolean).join(' · '),
        children: children && typeDiagram(company, t, children),
      });
    }
    if (max > min) {
      boxes.push({
        ...box, key: `${id}-optional`, mandatory: false,
        details: [t(min > 0 ? 'companies.upToMore' : 'companies.upTo', { count: max - min }), commandText(rule, t)].filter(Boolean).join(' · '),
        // Its contents are those of the mandatory box, when there is one.
        children: children && (min > 0 ? [] : typeDiagram(company, t, children)),
      });
    }
    return boxes;
  });
}
