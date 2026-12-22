import { describe, expect, it } from 'vitest';
import { slotsOf, unitFitsSlot } from '../../../src/domain/army/slots';
import type { SlotCriteria } from '../../../src/domain/schema/organisation';

const unit = { id: 'german-mg', type: 'infantry', faction: 'german', roles: ['machine-gun'] } as const;
const fits = (accepts: SlotCriteria, faction: 'german' | 'italy' = 'german') => unitFitsSlot(unit, { accepts }, faction);

describe('unitFitsSlot', () => {
  it.each<[string, SlotCriteria, boolean]>([
    ['its role', { roles: ['machine-gun', 'mortar'] }, true],
    ['another role', { roles: ['command'] }, false],
    ['its type', { types: ['infantry'] }, true],
    ['its type but another role', { types: ['infantry'], roles: ['command'] }, false],
    ['its role but another type', { types: ['tank'], roles: ['machine-gun'] }, false],
    ['its id', { roles: ['command'], include: ['german-mg'] }, true],
    ['only the id of another unit', { include: ['german-squad'] }, false],
    ['its role, excluding it', { roles: ['machine-gun'], exclude: ['german-mg'] }, false],
    ['its id, included and excluded', { include: ['german-mg'], exclude: ['german-mg'] }, false],
  ])('checks a slot that accepts %s', (_, accepts, expected) => expect(fits(accepts)).toBe(expected));

  it('never accepts a unit of another faction', () => {
    expect(fits({ include: ['german-mg'] }, 'italy')).toBe(false);
  });
});

it('finds the slots at any depth', () => {
  const slot = (id: string) => ({ id, min: 1, max: 1, accepts: {} });
  const rules = [slot('a'), { id: 'g', min: 1, max: 1, children: [slot('b'), { id: 'h', min: 0, max: 1, children: [slot('c')] }] }];
  expect(slotsOf(rules).map(({ id }) => id)).toEqual(['a', 'b', 'c']);
});
