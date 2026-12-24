/**
 * The rulebook explains the values that the battles use. Changing one of them means changing both.
 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { battleValues as values } from '../../src/data/battle';
import { ruleset } from '../../src/data/catalogue';

const chapter = (name: string) => readFileSync(`public/content/rules/es/${name}.adoc`, 'utf8');
const signed = (value: number) => (value < 0 ? String(value) : `+${value}`);
/** Second cell of the row of a table that starts with a text. */
const cell = (name: string, title: string) =>
  chapter(name).split('\n').find((line) => line.startsWith(`|${title} |`))?.split('|')[2]?.trim();

it('has the modifiers to hit', () => {
  const rows = {
    'Cobertura ligera': values.cover.light,
    'Cobertura pesada': values.cover.heavy,
    Atrincherado: values.cover.fortified,
    'Movimiento táctico': values.pace.tactical,
    'Movimiento de crucero': values.pace.cruise,
    'Infantería a descubierto': values.open.infantry,
    'Ametralladora contra infantería a descubierto': values.open.machineGun,
    'Objetivo expuesto': values.exposed,
    'Posición elevada': values.raised,
    Apuntado: values.aim,
    Vigilancia: values.watch,
    'Humo o polvo ligero': values.smoke.light,
    'Humo o polvo intenso': values.smoke.heavy,
  };
  for (const [title, value] of Object.entries(rows)) expect(cell('shooting', title), title).toBe(signed(value));
  expect(chapter('shooting')).toContain(`cruza a ${values.coverDistance}" o menos`);
  expect(chapter('shooting')).toContain(`arco frontal de ${values.frontArc}º`);
});

it('has the to-hit of each type and weight', () => {
  const { infantry, aircraft, towedBands, heavierTowed, vehicleBands, heavierVehicles } = ruleset.toHit;
  const tons = (value: number) => String(value).replace('.', ',');
  const rows = [
    ['Infantería', infantry],
    ['Aeronaves', aircraft],
    ...towedBands.map(({ maxTons, value }) => [`Armas remolcadas de hasta ${tons(maxTons)} toneladas`, value]),
    ['Armas remolcadas más pesadas', heavierTowed],
    ...vehicleBands.map(({ maxTons, value }) => [`Vehículos de hasta ${tons(maxTons)} toneladas`, value]),
    ['Vehículos más pesados', heavierVehicles],
  ];
  const table = chapter('shooting').split('|Objetivo |To-Hit\n')[1]!.split('\n|===')[0]!;
  expect(table.split('\n')).toEqual(rows.map(([title, value]) => `|${title} |${value}`));
  expect(chapter('unit-profile')).toContain(`${infantry} para la infantería, ${aircraft} para las aeronaves, entre ${towedBands[0]!.value} y ${heavierTowed} para las armas remolcadas y entre ${vehicleBands[0]!.value} y ${heavierVehicles} para los vehículos`);
  expect(chapter('light-fire')).toContain(`a cubierto (_to-hit_ ${infantry})`);
});

it('says that a 1 never completes a hit', () => {
  expect(chapter('shooting')).toContain('para llegar a un 7 hace falta un 6 seguido de 2+');
});

it('has the saves and the automatic fire', () => {
  const { light, heavy, fortified, explosive, closeRange } = values.save;
  for (const [title, save] of [['Ligera', light], ['Pesada', heavy], ['Atrincherado', fortified]] as const) {
    expect(chapter('shooting')).toContain(`|${title} |${save}+ |${save + explosive}+`);
  }
  expect(chapter('shooting')).toContain(`A ${closeRange}" o menos de quien dispara no hay salvación`);
  expect(chapter('shooting')).toContain(`ignora hasta ${values.automaticIgnoresCover} puntos de cobertura`);
  expect(chapter('shooting')).toContain(`atrincherado tiene un ${values.cover.fortified + values.automaticIgnoresCover}.`);
  expect(chapter('heavy-fire')).toContain(`empeora en ${explosive} la`);
  expect(chapter('light-fire')).toContain(`pierde ${values.naturalOneDisorder} puntos de organización en vez de uno`);
  expect(chapter('organization')).toContain(`o ${values.naturalOneDisorder} si el dado es un 1`);
});

it('has the effects of the organisation', () => {
  for (const [points, modifier] of values.disorder.entries()) {
    const expected = points === 0 ? 'Ninguno' : points < 6 ? `${modifier} al impactar` : 'No puede disparar ni acercarse a un enemigo a la vista';
    expect(cell('organization', String(points))).toBe(expected);
  }
});

it('has the penetration and the damage', () => {
  const heavy = chapter('heavy-fire');
  const { superficialMax, normalMax, criticalBonus } = values.damage;
  expect(heavy).toContain(`hasta un máximo de +${values.maxMargin}`);
  expect(heavy).toContain(`|0-${superficialMax} |Daño superficial |1`);
  expect(heavy).toContain(`|${superficialMax + 1}-${normalMax} |Daño normal |D6`);
  expect(heavy).toContain(`|>${normalMax} |Daño crítico |D6+${criticalBonus}`);
  const [straight, ...angles] = values.angles;
  expect(straight).toEqual({ upTo: 15, modifier: 0 });
  expect(angles.map(({ upTo }) => upTo)).toEqual([30, 45, 90]);
  expect([...heavy.matchAll(/^\|Desenfilado \S+ +\| (-\d)/gm)].map(([, value]) => Number(value))).toEqual(angles.map(({ modifier }) => modifier));

  const { calibreBands, largerCalibres, shapedCharge } = ruleset.damage;
  for (const { maxMM, value } of calibreBands) expect(cell('heavy-fire', `Hasta ${maxMM} mm`)).toBe(`+${value}`);
  expect(cell('heavy-fire', `Más de ${calibreBands[calibreBands.length - 1]!.maxMM} mm`)).toBe(`+${largerCalibres}`);
  expect(heavy).toContain(`cargas huecas tienen siempre un +${shapedCharge}`);
});

it('has the rules of morale, movement, actions and turns', () => {
  expect(chapter('morale')).toContain(`a ${values.moraleDistance}" o menos`);
  expect(chapter('movement')).toContain(`Tienen un ${values.pace.tactical} al impactar`);
  expect(chapter('movement')).toContain(`tienen un ${values.pace.cruise} al impactar`);
  expect(chapter('movement')).toContain(`(+${values.exposed})`);
  expect(chapter('actions')).toContain(`un +${values.aim} al impactar`);
  expect(chapter('actions')).toContain(`un ${values.watch} al impactar`);
  expect(chapter('round')).toContain(`después de ${values.turns} turnos`);
  expect(chapter('round')).toContain(`menor del ${values.drawShare * 100} %`);
});
