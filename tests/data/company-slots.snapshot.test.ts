/**
 * Records which units fit each slot, so that the effect of a new unit or role on every company
 * shows up in review. Check the diff before updating it with `vitest run -u`.
 */
import { expect, it } from 'vitest';
import { allCompanies, allUnits } from '../../src/data/catalogue';
import { slotsOf, unitFitsSlot } from '../../src/domain/army/slots';

it('keeps the recorded units of every slot', async () => {
  const empty = allCompanies.flatMap(({ faction, rules }) =>
    slotsOf(rules).filter((slot) => !allUnits.some((unit) => unitFitsSlot(unit, slot, faction))));
  expect(empty).toEqual([]);

  const lines = allCompanies.flatMap(({ id, faction, rules }) =>
    slotsOf(rules).flatMap((slot) =>
      allUnits.filter((unit) => unitFitsSlot(unit, slot, faction)).map((unit) => `${id} ${slot.id} ${unit.id}`)));

  await expect(`${lines.sort().join('\n')}\n`).toMatchFileSnapshot('../fixtures/company-slots.txt');
});
