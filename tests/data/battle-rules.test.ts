/**
 * The rulebook explains the values that the battles use. Changing one of them means changing both.
 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { battleValues as values } from '../../src/data/battle';
import { ruleset } from '../../src/data/catalogue';
import { chanceOf } from '../../src/domain/battle/dice';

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
    'Fuego de toda la tripulación': values.fullFire,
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
  expect(chapter('shooting')).toContain('Un impacto que necesita un 13 o más es imposible');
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
  expect(chapter('light-fire')).toContain(`Si el dado es un 1 y la unidad ya había perdido ${values.casualtyDisorder} puntos de organización o más, sufre también una baja`);
  expect(chapter('organization')).toContain(`o ${values.naturalOneDisorder} si el dado es un 1`);
});

it('has the effects of the organisation', () => {
  for (const [points, modifier] of values.disorder.entries()) {
    const expected = points === 0 ? 'Ninguno' : points < 6 ? `${modifier} al impactar` : 'No puede disparar ni acercarse a un enemigo a la vista';
    expect(cell('organization', String(points))).toBe(expected);
  }
});

it('counts the organisation by what is lost, never by what is left', () => {
  const text = chapter('organization');
  expect(values.recoveryPoints).toBe(2);
  expect(text).toContain('tira un D6 por cada dos puntos perdidos, redondeando hacia arriba e incluidos los de las bajas');
  expect(text).toContain('Contador azul');
  expect(text).toContain('Contador rojo');
  expect(text).not.toMatch(/valor de energía|organización perfecta|organización sean mínimos/);
  expect(chapter('unit-profile')).toContain('un dado por cada dos puntos perdidos, redondeando hacia arriba e incluidos los de las bajas');
  expect(chapter('unit-profile')).not.toContain('dificulta llegar a 0');
});

it('has the penetration and the damage', () => {
  const heavy = chapter('heavy-fire');
  const { superficial, normal, critical } = values.damage;
  expect(heavy).toContain(`hasta un máximo de +${values.maxMargin}`);
  expect(heavy).toContain(`se tira un *D6 - ${-values.penetrationDie}*`);
  expect(heavy).toContain(`|0-${superficial.upTo} |Daño superficial |${superficial.hitPoints} |${superficial.disorder}\n`);
  expect(heavy).toContain(`|${superficial.upTo + 1}-${normal.upTo} |Daño normal |D3+${normal.bonus} |${normal.disorder}\n`);
  expect(heavy).toContain(`|>${normal.upTo} |Daño crítico |D6+${critical.bonus} |${critical.disorder}\n`);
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
  expect(chapter('round')).toContain(`normalmente ${values.turns}`);
});

it('has the points of the objectives and of the destroyed units', () => {
  const { range, command, hold, contest } = values.objectives;
  const { low, medium, high } = values.destroyed;
  expect(chapter('missions')).toContain(`a ${range}" o menos`);
  const rows = {
    'Lo controla al empezar su fase de comandancia': command, 'Lo controla al acabar su turno': hold, 'Lo controlaba el rival al empezar el turno, y al acabarlo ya no': contest,
    [`Hasta ${low.upTo}`]: low.points, [`De ${low.upTo + 1} a ${medium.upTo}`]: medium.points, [`Más de ${medium.upTo}`]: high.points,
  };
  for (const [title, points] of Object.entries(rows)) expect(cell('missions', title), title).toBe(String(points));
});

it('has the bonus of command', () => {
  expect(chapter('chain-of-command')).toContain(`suman *${signed(values.commandRecovery)}* a cada uno de sus dados de recuperación`);
  const { normal, radio } = values.commandRange;
  expect(chapter('chain-of-command')).toContain(`|HQ de compañía\n|${normal}"\n|${radio}"\n\n|HQ de sección\n|${normal}"\n|${normal}"`);
});

it('has the same values in the summary of the wiki', () => {
  const summary = readFileSync('public/content/wiki/es/how-shooting-works.adoc', 'utf8');
  const row = (title: string) => summary.split('\n').find((line) => line.startsWith(`|${title} |`))?.split('|')[2]?.trim();
  const { cover, pace, disorder, open, exposed, raised, aim, save, damage, angles } = values;
  const { infantry, towedBands, heavierTowed, vehicleBands, heavierVehicles } = ruleset.toHit;
  const rows = {
    'Infantería': String(infantry),
    'Armas remolcadas': `${towedBands.map(({ value }) => value).join(', ')} o ${heavierTowed}, de la más ligera a la más pesada`,
    'Vehículos': `${vehicleBands.map(({ maxTons, value }) => `${value} hasta ${maxTons}`).join(' toneladas, ')} y ${heavierVehicles} los más pesados`,
    'Cobertura ligera, pesada o atrincherado': `${cover.light}, ${cover.heavy} o ${cover.fortified}`,
    'Quien dispara se ha movido: _Tactical_ o _Cruise_': `${pace.tactical} o ${pace.cruise}`,
    'Quien dispara ha perdido organización: 1-2, 3-4 o 5 puntos': `${disorder[1]}, ${disorder[3]} o ${disorder[5]}`,
    'Infantería a descubierto': signed(open.infantry),
    'Ráfaga de ametralladora contra infantería a descubierto': signed(open.machineGun),
    'Infantería que se ha movido en _Dash_': signed(exposed),
    'Disparo desde una colina a un objetivo que no está en ella': signed(raised),
    'Ha apuntado en su turno anterior': signed(aim),
    [`0-${damage.superficial.upTo}`]: 'Superficial',
    [`${damage.superficial.upTo + 1}-${damage.normal.upTo}`]: 'Normal',
    [`>${damage.normal.upTo}`]: 'Crítico',
  };
  for (const [title, text] of Object.entries(rows)) expect(row(title), title).toBe(text);
  const chances = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12].map((need) => `|${need === 2 ? '2 o menos' : need === 8 ? '7 u 8' : need} |${Math.round(chanceOf(need) * 100)} %`).join('\n');
  expect(chanceOf(7)).toBe(chanceOf(8));
  for (const text of [
    chances,
    `ignoran hasta ${values.automaticIgnoresCover} puntos de cobertura`,
    `salva con ${save.light}+ en cobertura ligera y con ${save.heavy}+ en pesada o atrincherado`,
    `a ${save.closeRange}" o menos`,
    `arco frontal de ${values.frontArc}º`,
    `El dado es un 1 y falla |${values.naturalOneDisorder} puntos |Solo si ya había perdido ${values.casualtyDisorder} o más`,
    `hasta un máximo de +${values.maxMargin}`,
    `${angles[1]!.modifier} de 15º a 30º, ${angles[2]!.modifier} de 30º a 45º y ${angles[3]!.modifier} a partir`,
    `|Superficial |${damage.superficial.hitPoints} |${damage.superficial.disorder}\n`,
    `|Normal |D3+${damage.normal.bonus} |${damage.normal.disorder}\n`,
    `|Crítico |D6+${damage.critical.bonus} |${damage.critical.disorder}\n`,
    `*D6 - ${-values.penetrationDie} + penetración`,
  ]) expect(summary).toContain(text);
});
