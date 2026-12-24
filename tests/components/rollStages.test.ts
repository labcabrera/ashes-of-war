import { expect, it } from 'vitest';
import { stagesOf } from '../../src/components/battle/rollStages';

const VEHICLE = ['penetration', 'resilience', 'damage', 'lost'] as const;
const text = (...args: Parameters<typeof stagesOf>) => stagesOf(...args).map(({ stage, state }) => `${stage} ${state}`);

it('an attack goes through its phases, and says which ones were not needed', () => {
  expect(text(VEHICLE, [], 'shot')).toEqual(['hit current', 'armour pending', 'hitPoints pending', 'result pending']);
  expect(text(VEHICLE, ['shot'], 'again')).toEqual(text(VEHICLE, [], 'shot'));
  expect(text(VEHICLE, ['shot', 'penetration'], 'damage')).toEqual(['hit done', 'armour done', 'hitPoints current', 'result pending']);
  expect(text(VEHICLE, ['shot', 'penetration', 'resilience'])).toEqual(['hit done', 'armour done', 'hitPoints skipped', 'result current']);
  expect(text(['suppression', 'save'], ['shot', 'suppression'], 'save')).toEqual(['hit done', 'organisation done', 'casualties current', 'result pending']);
  expect(text([], ['shot'])).toEqual(['hit done', 'result current']);
});
