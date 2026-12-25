/**
 * Battles: preparing them, playing them with the pointer and the keyboard, and keeping them.
 */
import { readFileSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import { ARMIES_KEY, expect, test } from './fixtures';

const BATTLES_KEY = 'aow:battles';
const [TIGER, T34, GRENADIERS, RIFLES, PAK] = ['german-tiger-i', 'soviet-union-t-34-76-1942', 'german-wehrmacht-grenadier-squad', 'soviet-union-rifle-squad', 'german-7.5-cm-pak-40'];
const river = JSON.parse(readFileSync('src/data/maps/river-crossing.json', 'utf8'));
const { version } = JSON.parse(readFileSync('src/data/ruleset.json', 'utf8'));

const keep = (page: Page, key: string, value: unknown) =>
  page.addInitScript(([name, text]) => {
    if (!localStorage.getItem(name!)) localStorage.setItem(name!, text!);
  }, [key, JSON.stringify(value)]);
const stored = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.battles ?? [], BATTLES_KEY);
const storedUnit = async (page: Page, id: string) => (await stored(page))[0].units.find((unit: { id: string }) => unit.id === id);

const army = (id: string, name: string, faction: string, units: Array<[string, number]>) => ({
  id, name, mode: 'free', armyTypeId: 'regular', faction, savedAt: '', rulesetVersion: version,
  nodes: [
    { id: 'root', kind: 'army', label: name, parentId: null },
    { id: 'company', kind: 'company', label: '', parentId: 'root' },
    ...units.map(([unitId, quantity], index) => ({ id: `u${index}`, kind: 'unit', label: '', parentId: 'company', unitId, quantity })),
  ],
});
const keepArmies = (page: Page, ...armies: unknown[]) => keep(page, ARMIES_KEY, { _version: 5, armies });

const HIT_POINTS: Record<string, number> = { [TIGER!]: 11, [T34!]: 7, [GRENADIERS!]: 6, [RIFLES!]: 6, [PAK!]: 8 };
const piece = (id: string, unitId: string, at?: [number, number], extra = {}) => ({
  id, unitId, side: Number(id[0]), status: 'ready', ...(at && { at: { x: at[0], y: at[1] } }), angle: id[0] === '0' ? 90 : 270, hitPoints: HIT_POINTS[unitId],
  casualties: 0, disorder: 0, shaken: false, bloodied: false, alarmed: false, failedRecovery: 0, watching: false, dugIn: false,
  fired: [], used: {}, jammed: {}, ...extra,
});
const battle = (phase: string, units: unknown[], extra = {}) => ({
  id: 'b1', map: { ...river, name: 'Empty', savedAt: '', elements: [] }, forces: [{ name: 'Germans', cost: 500 }, { name: 'Soviets', cost: 500 }],
  units, first: 0, active: 0, phase, playerTurn: phase === 'deployment' ? 0 : 1, dice: 5, log: [], rulesetVersion: version, savedAt: '', ...extra,
});
const keepBattle = (page: Page, ...args: Parameters<typeof battle>) => keep(page, BATTLES_KEY, { _version: 1, battles: [battle(...args)] });

/** A place of the table on the screen, in inches. */
async function spot(page: Page, [x, y]: [number, number]): Promise<[number, number]> {
  const table = page.getByRole('group', { name: 'Empty', exact: true });
  return table.evaluate((svg, [left, top]) => {
    const point = new DOMPoint(left, top).matrixTransform((svg as SVGSVGElement).getScreenCTM()!);
    return [point.x, point.y] as [number, number];
  }, [x, y] as const);
}
const press = async (page: Page, at: [number, number]) => page.mouse.click(...(await spot(page, at)));
async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...(await spot(page, from)));
  await page.mouse.down();
  await page.mouse.move(...(await spot(page, to)), { steps: 5 });
  await page.mouse.up();
}
const phase = (page: Page) => page.getByRole('list', { name: 'Phases' }).locator('[aria-current="step"]');
const roster = (page: Page) => page.getByRole('region', { name: 'Units' });
const log = (page: Page) => page.getByRole('region', { name: 'Log' });
/** Opens what a button has over the table, and leaves it there. */
const openDrawer = async (page: Page, name: 'Units' | 'Log' | 'Keys') => {
  const button = page.getByRole('button', { name, exact: true });
  if (await button.getAttribute('aria-expanded') === 'false') await button.click();
};
const panel = (page: Page, name: string | RegExp = 'Tiger I') => page.getByRole('dialog', { name, exact: typeof name === 'string' });
/** Any part of the table, as it is seen. */
const viewBox = (page: Page) => page.getByRole('group', { name: 'Empty', exact: true }).getAttribute('viewBox');

/** Rolls every group of dice that an order needs. */
async function rollDice(page: Page) {
  const random = page.getByRole('button', { name: 'Roll at random' });
  await expect(random).toBeVisible();
  // An attack ends with its results, which lead to the next weapon.
  const end = page.getByRole('dialog').filter({ has: page.getByRole('list', { name: 'Steps of the roll' }) }).getByRole('button', { name: /^(Close|Next weapon)$/ });
  while (await random.or(end).isVisible()) {
    if (await end.isVisible()) {
      await end.click();
      continue;
    }
    await random.click();
    await page.getByRole('button', { name: 'Continue' }).click();
  }
}

test('without lists, the page leads to the army builder', async ({ page }) => {
  await page.goto('/battles');
  await expect(page.getByText('You need at least one saved list to play.')).toBeVisible();
  await page.getByRole('link', { name: 'Create a list' }).click();
  await expect(page).toHaveURL(/army-builder/);
});

test.describe('on a large screen', () => {
  test.skip(({ isMobile }) => isMobile, 'needs a large screen');

  test('a battle is prepared, deployed and started', async ({ page }) => {
    await keepArmies(
      page,
      { ...army('a', 'Kampfgruppe', 'german', [[TIGER!, 1], [GRENADIERS!, 2], ['german-medium-mortar-team', 1]]), player: 'Ana' },
      army('b', 'Rifles', 'soviet-union', [[T34!, 1], [RIFLES!, 1]]),
    );
    await page.goto('/battles');
    const start = page.getByRole('button', { name: 'Start the battle' });
    await expect(start).toBeDisabled();
    for (const [label, name] of [['Map', 'Open fields'], ['List of side A', 'Kampfgruppe'], ['List of side B', 'Rifles']] as const) {
      await page.getByRole('combobox', { name: label }).click();
      await page.getByRole('option', { name }).click();
    }
    await expect(page.getByText('no rules for indirect fire yet')).toBeVisible();
    await expect(page.getByText(/^\d+ points, 3 units$/)).toBeVisible();
    await expect(page.getByText('One side has more than 10% more points than the other.')).toBeVisible();
    await start.click();

    await expect(page.getByRole('heading', { level: 1, name: 'Kampfgruppe against Rifles' })).toBeVisible();
    await page.getByRole('button', { name: 'Roll the dice' }).click();
    await rollDice(page);
    await openDrawer(page, 'Log');
    await expect(log(page).getByText(/^Initiative: .*It goes to Side (A: Ana \(Kampfgruppe\)|B: Rifles)/)).toBeVisible();
    const [before] = await stored(page);
    await page.getByRole('button', { name: 'Zone 2 (bottom)' }).click();
    await expect.poll(async () => (await stored(page))[0].map.zones[before.first]).toEqual(before.map.zones[1]);
    const confirm = page.getByRole('button', { name: 'Confirm and pass' });
    await expect(confirm).toBeDisabled();
    await page.getByRole('button', { name: 'Place one automatically' }).click();
    await confirm.click();
    await expect.poll(async () => (await stored(page))[0].active).toBe(1 - before.first);
    await page.getByRole('button', { name: 'Deploy everything (both sides)' }).click();
    await confirm.click();
    await expect(page.getByRole('heading', { name: /^Turn 1 of 6 · Side/ })).toBeVisible();
    await expect(phase(page)).toHaveText(/Command/);
    const [saved] = await stored(page);
    expect(saved.units).toHaveLength(5);
    expect(saved.units.every((unit: { at?: unknown }) => unit.at)).toBe(true);

    // The battle goes on with its units although its list is gone.
    await page.evaluate((key) => localStorage.removeItem(key), ARMIES_KEY);
    await page.goto('/battles');
    await page.getByRole('link', { name: 'Continue' }).click();
    await openDrawer(page, 'Units');
    await expect(roster(page).getByRole('button', { name: /^Tiger I/ })).toBeVisible();
  });

  test('units are dragged from the list and on the table, one by one', async ({ page }) => {
    await keepBattle(page, 'deployment', [piece('0-1', TIGER!), piece('0-2', GRENADIERS!), piece('1-1', T34!)]);
    await page.goto('/battles/b1');
    const reserve = (side: 'A' | 'B') => page.getByRole('region', { name: `Available units. Side ${side}` });
    const available = reserve('A');
    // Each side has its units, with their photograph, at one side of the table.
    const table = (await page.getByRole('region', { name: 'Table' }).boundingBox())!;
    expect((await reserve('A').boundingBox())!.x).toBeLessThan(table.x);
    expect((await reserve('B').boundingBox())!.x).toBeGreaterThan(table.x + table.width - 1);
    await expect(reserve('A').locator('img')).toHaveCount(2);
    await expect(reserve('B').getByRole('button', { name: /T-34/ })).toBeDisabled();
    const card = available.getByRole('button', { name: 'Tiger I' });
    const dragCard = async (to: [number, number]) => {
      const target = await spot(page, to);
      const box = (await card.boundingBox())!;
      await page.mouse.move(box.x + 40, box.y + 20);
      await page.mouse.down();
      await page.mouse.move(box.x + 80, box.y + 30, { steps: 3 });
      await page.mouse.move(...target, { steps: 5 });
      await page.mouse.up();
    };
    const place = async () => { const { at } = await storedUnit(page, '0-1'); return at && [Math.round(at.x), Math.round(at.y)]; };
    await dragCard([20, 24]);
    await expect(page.getByRole('alert').filter({ hasText: 'It is outside its deployment zone.' })).toBeInViewport();
    expect(await place()).toBeUndefined();
    await dragCard([20, 5]);
    await expect.poll(place).toEqual([20, 5]);
    await expect(card).toHaveCount(0);
    await page.getByRole('button', { name: 'Turn right' }).click();
    await expect.poll(async () => (await storedUnit(page, '0-1')).angle).toBe(105);
    await drag(page, [20, 5], [30, 8]);
    await expect.poll(place).toEqual([30, 8]);
    await drag(page, [30, 8], [30, 24]);
    expect(await place()).toEqual([30, 8]);

    await page.getByRole('button', { name: 'Confirm and pass' }).click();
    await expect(phase(page)).toHaveText(/Deployment/);
    await expect(page.getByRole('heading', { name: 'Side B: Soviets' }).first()).toBeVisible();
    await reserve('B').getByRole('button', { name: /T-34/ }).focus();
    for (const key of ['Enter', 'ArrowUp', 'm']) await page.keyboard.press(key);
    await expect.poll(async () => (await stored(page))[0].active).toBe(0);
    // What is confirmed stays where it is.
    await drag(page, [30, 8], [40, 8]);
    expect(await place()).toEqual([30, 8]);
  });

  test('a zone is chosen on the table', async ({ page }) => {
    await keepBattle(page, 'zone', [piece('0-1', TIGER!), piece('1-1', T34!)]);
    await page.goto('/battles/b1');
    await press(page, [36, 45]);
    await expect(phase(page)).toHaveText(/Deployment/);
    await expect(page.getByRole('heading', { name: 'Side A: Germans' }).first()).toBeVisible();
    expect((await stored(page))[0].map.zones).toEqual([river.zones[1], river.zones[0]]);
  });

  test('a unit follows a path, and its movement is undone', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', GRENADIERS!, [20, 10]), piece('0-2', TIGER!, [50, 10]), piece('1-1', T34!, [60, 45])]);
    await page.goto('/battles/b1');
    await press(page, [20, 10]);
    await page.keyboard.down('Shift');
    await press(page, [22, 13]);
    await press(page, [24, 13]);
    await page.keyboard.up('Shift');
    await expect(page.getByText(/^Goes 5\.\d" and uses/)).toBeVisible();
    await page.getByRole('button', { name: 'Move', exact: true }).click();
    await expect.poll(async () => Math.round((await storedUnit(page, '0-1')).at.x)).toBe(24);
    // The last event is always seen, without opening the log.
    await expect(page.getByRole('region', { name: 'Last event' })).toContainText(/moves 5/);
    await openDrawer(page, 'Log');
    await expect(log(page).getByText(/moves 5/)).toBeVisible();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await storedUnit(page, '0-1')).at).toEqual({ x: 20, y: 10 });
    await expect(log(page).getByText('Nothing has happened yet.')).toBeVisible();
    await log(page).locator('..').getByRole('button', { name: 'Close' }).click();

    // Farther than it can go, the way ends where it can.
    await page.keyboard.down('Shift');
    await press(page, [20, 40]);
    await page.keyboard.up('Shift');
    await expect(page.getByText(/^Goes 6" and uses (99|100)%/)).toBeVisible();
    await press(page, [50, 10]);
    await expect(page.getByRole('button', { name: 'Dash' })).toBeDisabled();
    await expect(page.getByText('A vehicle that did not move in its last turn cannot dash.')).toBeVisible();
  });

  test('a unit shows its zone and its rules, and is dragged round a building', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [50, 10]), piece('1-1', T34!, [60, 45])], {
      map: { ...river, name: 'Empty', savedAt: '', elements: [{ id: 'h', kind: 'building', x: 24, y: 10, width: 3, height: 3, angle: 0 }] },
    });
    await page.goto('/battles/b1');
    const zone = page.getByTestId('reach');
    const rules = page.getByRole('region', { name: 'Game profile' });
    await expect(zone).toHaveCount(0);
    await expect(rules).toHaveCount(0);
    await press(page, [20, 10]);
    await expect(zone).toBeVisible();
    // The profile is folded until it is asked for, and stays open for the next units.
    await expect(rules).toHaveCount(0);
    await panel(page).getByRole('button', { name: 'Game profile' }).click();
    await expect(rules).toContainText('8.8 cm KwK 36');
    await expect(rules).toContainText('Armour Profile');
    const tactical = await zone.locator('path').first().getAttribute('d');
    await page.getByRole('button', { name: 'Cruise' }).click();
    await expect(zone.locator('path').first()).not.toHaveAttribute('d', tactical!);

    // A key inside the dialog of a rule does nothing on the table.
    await rules.getByRole('button').first().click();
    const explanation = page.locator('[role="dialog"][aria-modal]');
    await expect(explanation).toBeVisible();
    await page.keyboard.press('n');
    await page.keyboard.press('Escape');
    await expect(explanation).toBeHidden();
    await expect(panel(page)).toBeVisible();

    // Escape leaves it where it was.
    const start = { x: 20, y: 10 };
    await page.mouse.move(...(await spot(page, [20, 10])));
    await page.mouse.down();
    await page.mouse.move(...(await spot(page, [22, 12])), { steps: 4 });
    await expect(page.getByText(/^Goes 2\.\d" and uses/)).toBeVisible();
    await page.keyboard.press('Escape');
    await page.mouse.up();
    expect((await storedUnit(page, '0-1')).at).toEqual(start);

    // Out of its zone, it goes as far as it can in that direction.
    await drag(page, [20, 10], [20, 44]);
    await expect.poll(async () => (await storedUnit(page, '0-1')).pace).toBe('cruise');
    const { at: far } = await storedUnit(page, '0-1');
    expect(Math.abs(far.x - 20)).toBeLessThan(0.2);
    expect(far.y).toBeGreaterThan(15);
    expect(far.y).toBeLessThan(44);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await storedUnit(page, '0-1')).at).toEqual(start);

    await drag(page, [20, 10], [27, 10]);
    await expect.poll(async () => { const { at } = await storedUnit(page, '0-1'); return [Math.round(at.x), Math.round(at.y)]; }).toEqual([27, 10]);
    await expect(zone).toHaveCount(0);
    // What has moved cannot be dragged again, but it can be undone.
    await drag(page, [27, 10], [30, 10]);
    expect(Math.round((await storedUnit(page, '0-1')).at.x)).toBe(27);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await storedUnit(page, '0-1')).at).toEqual(start);

    // Without choosing it before, and with the rules of any unit.
    await drag(page, [50, 10], [52, 12]);
    await expect.poll(async () => (await storedUnit(page, '0-2')).pace).toBe('cruise');
    await press(page, [60, 45]);
    await expect(panel(page, /^T-34/)).toBeVisible();
    await expect(rules).toBeVisible();
    await expect(panel(page, /^T-34/).getByRole('button', { name: 'Move', exact: true })).toHaveCount(0);
  });

  test('what the chosen unit sees is shown, also while it is moved, and can be hidden', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [60, 45])], {
      map: { ...river, name: 'Empty', savedAt: '', elements: [{ id: 'w', kind: 'woods', x: 34, y: 10, width: 6, height: 6, angle: 0 }] },
    });
    await page.goto('/battles/b1');
    const sight = page.getByTestId('sight');
    const [open, cover] = ['open', 'cover'].map((kind) => sight.locator(`[data-sight="${kind}"]`)) as [Locator, Locator];
    const isIn = (area: Locator, x: number, y: number) => area.evaluate((path, at) => (path as SVGPathElement).isPointInFill(new DOMPoint(at[0], at[1])), [x, y] as const);
    const start = async () => {
      await page.mouse.move(...(await spot(page, [20, 10])));
      await page.mouse.down();
      await page.mouse.move(...(await spot(page, [20, 14])), { steps: 4 });
    };
    await expect(sight).toHaveCount(0);
    // Choosing it is enough, and it follows the unit when it is moved.
    await press(page, [20, 10]);
    await expect(sight).toBeVisible();
    expect(await isIn(open, 50, 10)).toBe(false);
    expect(await isIn(open, 48, 1)).toBe(true);
    await start();
    await expect.poll(() => isIn(open, 48, 1)).toBe(false);
    expect([await isIn(open, 26, 10), await isIn(cover, 26, 10)]).toEqual([true, false]);
    expect([await isIn(open, 34, 10), await isIn(cover, 34, 10)]).toEqual([false, true]);
    expect([await isIn(open, 50, 5.5), await isIn(cover, 50, 5.5)]).toEqual([false, false]);
    await page.keyboard.press('Escape');
    await page.mouse.up();

    await page.getByRole('button', { name: /^Sight of the chosen unit/ }).click();
    await expect(sight).toHaveCount(0);
    await page.reload();
    await start();
    await expect(page.getByText(/^Goes \d/)).toBeVisible();
    await expect(sight).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.mouse.up();
  });

  test('the enemies that the chosen unit sees are highlighted', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 24]), piece('0-2', PAK!, [20, 34]), piece('1-1', T34!, [50, 24]), piece('1-2', T34!, [50, 40]), piece('1-3', GRENADIERS!, [36, 24])], {
      map: { ...river, name: 'Empty', savedAt: '', elements: [{ id: 'w', kind: 'woods', x: 36, y: 24, width: 6, height: 6, angle: 0 }] },
    });
    await page.goto('/battles/b1');
    const seen = () => page.locator('[data-seen]').evaluateAll((all) => all.map((one) => `${(one.parentElement as Element).getAttribute('data-part')} ${(one as SVGElement).dataset.seen}`));
    await expect(page.locator('[data-part="unit:0-1"]')).toBeVisible();
    expect(await seen()).toEqual([]);
    await press(page, [20, 24]);
    await expect.poll(seen).toEqual(['unit:1-2 open', 'unit:1-3 cover']);
    await expect(page.getByRole('img', { name: /T-34.*In sight, in the open/ })).toHaveCount(1);
    // Those of the enemy can be looked at too.
    await press(page, [50, 40]);
    await expect.poll(seen).toEqual(['unit:0-1 open', 'unit:0-2 open']);
    await page.getByRole('button', { name: /^Sight of the chosen unit/ }).click();
    await expect.poll(seen).toEqual([]);
  });

  test('the firing angles of the chosen unit are shown, and can be hidden', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 20]), piece('0-2', PAK!, [40, 30]), piece('1-1', T34!, [60, 45])]);
    await page.goto('/battles/b1');
    const arcs = page.getByTestId('arcs');
    const spans = () => arcs.locator('[data-span]').evaluateAll((all) => all.map((arc) => (arc as SVGElement).dataset.span));
    await expect(arcs).toHaveCount(0);
    await press(page, [20, 20]);
    await expect.poll(spans).toEqual(['360', '90']);
    await press(page, [40, 30]);
    await expect.poll(spans).toEqual(['90']);
    // It follows the unit when it turns.
    const angle = () => arcs.locator('[data-span]').getAttribute('data-angle');
    const before = await angle();
    await page.keyboard.press('r');
    await expect.poll(angle).not.toBe(before);

    await page.getByRole('button', { name: 'Firing angles of the chosen unit' }).click();
    await expect(arcs).toHaveCount(0);
    await page.reload();
    await press(page, [20, 20]);
    await expect(panel(page)).toBeVisible();
    await expect(arcs).toHaveCount(0);
  });

  test('units are turned with a handle, also after moving', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [50, 10]), piece('0-3', PAK!, [40, 46]), piece('1-1', T34!, [60, 45])]);
    await page.goto('/battles/b1');
    const handle = page.getByTestId('turn-handle');
    const angle = async (id: string) => (await storedUnit(page, id)).angle;
    await press(page, [50, 10]);
    await drag(page, [50, 13.8], [35, 10]);
    await expect.poll(() => angle('0-2')).toBe(180);
    await press(page, [20, 10]);
    await expect(handle).toBeVisible();
    // It looks down: the handle is under it.
    await drag(page, [20, 13.8], [35, 10]);
    await expect.poll(() => angle('0-1')).toBe(0);
    expect((await storedUnit(page, '0-1')).at).toEqual({ x: 20, y: 10 });
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(() => angle('0-1')).toBe(90);

    await page.mouse.move(...(await spot(page, [20, 13.8])));
    await page.mouse.down();
    await page.mouse.move(...(await spot(page, [30, 10])), { steps: 4 });
    await page.keyboard.press('Escape');
    await page.mouse.up();
    expect(await angle('0-1')).toBe(90);

    await drag(page, [20, 10], [26, 10]);
    await expect.poll(() => angle('0-1')).toBe(0);
    await drag(page, [29.8, 10], [26, 30]);
    await expect.poll(() => angle('0-1')).toBe(90);
    expect((await storedUnit(page, '0-1')).pace).toBe('tactical');

    // Without room in front, the handle is behind and the gun looks to the other side.
    await press(page, [40, 46]);
    await drag(page, [40, 42.2], [30, 46]);
    await expect.poll(() => angle('0-3')).toBe(0);
  });

  test('the table takes the room of the window, without scrolling the page', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [60, 45])]);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/battles/b1');
    const [[left, top], [right, bottom]] = [await spot(page, [0, 0]), await spot(page, [72, 48])];
    expect(right - left).toBeGreaterThan(1300);
    const table = (await page.getByRole('region', { name: 'Table' }).boundingBox())!;
    expect(top).toBeGreaterThanOrEqual(table.y);
    expect(bottom).toBeLessThanOrEqual(table.y + table.height);
    const scrolls = () => page.evaluate(() => document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth);
    expect(await scrolls()).toBe(false);
    await page.setViewportSize({ width: 900, height: 700 });
    expect(await scrolls()).toBe(false);
    // The zones are only for the deployment.
    await expect(page.locator('[data-part^="zone:"]')).toHaveCount(0);

    // The log does not change what is seen.
    const seen = await viewBox(page);
    await openDrawer(page, 'Log');
    await log(page).locator('..').getByRole('button', { name: 'Close' }).click();
    await expect(log(page)).toHaveCount(0);
    expect(await viewBox(page)).toBe(seen);
  });

  test('the wheel zooms at the pointer, and dragging moves the table or a unit', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [40, 24])]);
    await page.goto('/battles/b1');
    const start = { x: 20, y: 10 };
    const at = async () => (await storedUnit(page, '0-1')).at;
    const before = await spot(page, [30, 20]);
    await page.mouse.move(...before);
    for (let turn = 0; turn < 2; turn += 1) await page.mouse.wheel(0, -200);
    await expect.poll(async () => Number((await viewBox(page))!.split(' ')[3])).toBeLessThan(30);
    const after = await spot(page, [30, 20]);
    expect(Math.hypot(after[0] - before[0], after[1] - before[1])).toBeLessThan(1);
    expect(await page.evaluate(() => scrollY)).toBe(0);

    // From an empty place, with a unit chosen: it is still chosen, and nothing is ordered.
    await press(page, [20, 10]);
    await expect(panel(page)).toBeVisible();
    const push = async (from: [number, number], button: 'left' | 'middle') => {
      const [x, y] = await spot(page, from);
      await page.mouse.move(x, y);
      await page.mouse.down({ button });
      await page.mouse.move(x + 60, y + 40, { steps: 4 });
      await page.mouse.up({ button });
      const moved = await spot(page, from);
      return [Math.round(moved[0] - x), Math.round(moved[1] - y)];
    };
    expect(await push([30, 18], 'left')).toEqual([60, 40]);
    await expect(panel(page)).toBeVisible();
    // Units that cannot be moved move the table too, and the middle button always does.
    expect(await push([40, 24], 'left')).toEqual([60, 40]);
    await expect(panel(page)).toBeVisible();
    expect(await push([20, 10], 'middle')).toEqual([60, 40]);
    expect(await at()).toEqual(start);

    // A unit that can move is dragged, and the table stays.
    const seen = await viewBox(page);
    await drag(page, [20, 10], [23, 11]);
    await expect.poll(async () => Math.round((await at()).x)).toBe(23);
    expect(await viewBox(page)).toBe(seen);

    await page.getByRole('button', { name: 'Whole table' }).click();
    await expect(page.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
    const whole = await viewBox(page);
    await page.keyboard.press('+');
    await expect.poll(() => viewBox(page)).not.toBe(whole);
    await page.keyboard.press('0');
    await expect.poll(() => viewBox(page)).toBe(whole);
  });

  test('the panel of a unit shows what it has lost and does not hide it', async ({ page }) => {
    const corners: Array<[number, number]> = [[4, 4], [68, 4], [4, 44], [68, 44]];
    await keepBattle(page, 'movement', [
      ...corners.map((place, index) => piece(`0-${index}`, TIGER!, place, { hitPoints: 7, disorder: 2, number: index + 1 })),
      piece('1-1', T34!, [36, 24]),
    ]);
    await page.goto('/battles/b1');
    for (const [index, place] of corners.entries()) {
      // Another panel may be over the next unit.
      await page.keyboard.press('Escape');
      const [x, y] = await spot(page, place);
      await page.mouse.click(x, y);
      const dialog = panel(page, `Tiger I ${index + 1}`);
      await expect(dialog.getByRole('meter', { name: 'Hit points' })).toHaveAttribute('aria-valuetext', '7 of 11');
      await expect(dialog.getByRole('meter', { name: 'Organisation lost' })).toHaveAttribute('aria-valuetext', '2 of 6');
      const box = (await dialog.boundingBox())!;
      expect(x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height).toBe(false);
    }
    await panel(page, 'Tiger I 4').getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('the last movement is undone under its unit, until another one moves', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [50, 10]), piece('1-1', T34!, [60, 45])]);
    await page.goto('/battles/b1');
    const icon = page.getByRole('button', { name: 'Undo its movement' });
    const at = async (id: string) => (await storedUnit(page, id)).at;
    await expect(icon).toHaveCount(0);
    await drag(page, [20, 10], [26, 10]);
    await expect(icon).toHaveCount(1);
    // Turning another unit does not take it away, and is kept.
    await press(page, [50, 10]);
    await drag(page, [50, 13.8], [35, 10]);
    await expect.poll(async () => (await storedUnit(page, '0-2')).angle).toBe(180);
    await icon.click();
    await expect.poll(() => at('0-1')).toEqual({ x: 20, y: 10 });
    expect((await storedUnit(page, '0-1')).pace).toBeUndefined();
    expect((await storedUnit(page, '0-2')).angle).toBe(180);
    await expect(icon).toHaveCount(0);

    await drag(page, [20, 10], [26, 10]);
    await expect.poll(async () => (await at('0-1')).x).toBeCloseTo(26, 0);
    await drag(page, [50, 10], [50, 13]);
    await expect.poll(async () => (await at('0-2')).y).toBeCloseTo(13, 0);
    await expect(icon).toHaveCount(1);
    await icon.press('Enter');
    await expect.poll(() => at('0-2')).toEqual({ x: 50, y: 10 });
    expect((await at('0-1')).x).toBeCloseTo(26, 0);
    await page.getByRole('button', { name: 'Go to actions' }).click();
    await expect(icon).toHaveCount(0);
  });

  test('a click on the map, out of the units, deselects', async ({ page }) => {
    const units = [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [50, 10]), piece('1-1', T34!, [20, 34])];
    await keepBattle(page, 'movement', units);
    await page.goto('/battles/b1');
    // Inside its zone, on the line of its front arc, and out of it.
    for (const place of [[23, 13], [60, 30]] as Array<[number, number]>) {
      await press(page, [20, 10]);
      await expect(page.getByTestId('reach')).toBeVisible();
      await press(page, place);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByTestId('reach')).toHaveCount(0);
    }
    expect((await storedUnit(page, '0-1')).at).toEqual({ x: 20, y: 10 });

    // The targets given to its weapons are kept.
    await page.getByRole('button', { name: 'Go to actions' }).click();
    await page.getByRole('button', { name: 'Go to combat' }).click();
    await press(page, [20, 10]);
    await page.getByRole('dialog').getByRole('button', { name: /KwK 36/ }).click();
    await press(page, [20, 34]);
    await press(page, [36, 24]);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await press(page, [20, 10]);
    await expect(page.getByRole('button', { name: 'Shoot with 1 weapon' })).toBeEnabled();
  });

  test.describe('with a touch screen', () => {
    test.use({ hasTouch: true });

    test('a unit is moved by pressing a place of its zone', async ({ page }) => {
      await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [60, 45])]);
      await page.goto('/battles/b1');
      const tap = async (at: [number, number]) => page.touchscreen.tap(...(await spot(page, at)));
      await tap([20, 10]);
      await tap([24, 10]);
      await page.getByRole('button', { name: 'Move', exact: true }).tap();
      await expect.poll(async () => Math.round((await storedUnit(page, '0-1')).at.x)).toBe(24);
      await tap([60, 20]);
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('a finger moves the table and two zoom', async ({ page, context }) => {
      await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [60, 45])]);
      await page.goto('/battles/b1');
      const [x, y] = await spot(page, [36, 24]);
      const session = await context.newCDPSession(page);
      const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: Array<[number, number]>) =>
        session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([left, top], id) => ({ x: left, y: top, id })) });
      const height = async () => Number((await viewBox(page))!.split(' ')[3]);
      const whole = await height();
      await send('touchStart', [x - 40, y], [x + 40, y]);
      for (const apart of [60, 90, 120]) await send('touchMove', [x - apart, y], [x + apart, y]);
      await send('touchEnd');
      await expect.poll(async () => whole / (await height())).toBeCloseTo(3, 0);
      const before = await spot(page, [36, 24]);
      await send('touchStart', [x, y]);
      for (const step of [20, 40, 60]) await send('touchMove', [x + step, y]);
      await send('touchEnd');
      expect(Math.round((await spot(page, [36, 24]))[0] - before[0])).toBe(60);
    });
  });

  test('a shot shows its chance before, and is the same after reloading', async ({ page }) => {
    const units = [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [30, 10]), piece('1-1', T34!, [20, 34]), piece('1-2', RIFLES!, [60, 34])];
    await keepBattle(page, 'combat', units, {
      map: { ...river, name: 'Empty', savedAt: '', elements: [{ id: 'h', kind: 'building', x: 40, y: 22, width: 6, height: 6, angle: 0 }] },
    });
    await page.goto('/battles/b1');
    await press(page, [20, 10]);
    await panel(page).getByRole('button', { name: /KwK 36/ }).click();
    const targets = page.getByLabel('Targets');
    await expect(targets.getByRole('button', { name: /Rifle/ })).toContainText('Building blocks the sight.');
    await press(page, [20, 34]);
    await expect(targets.getByRole('button', { name: /T-34/ })).toContainText('24", up to 67% to hit');
    await page.getByRole('button', { name: 'Shoot with 1 weapon' }).click();
    // The way of shooting is chosen here, with the values of each one.
    const modes = page.getByRole('radiogroup', { name: 'Choose how it shoots' }).getByRole('radio');
    await expect(modes.first()).toBeChecked();
    await expect(modes.first()).toContainText('Penetration 11 + D6 -3 against armour 9 (front)');
    await expect(modes.first()).toContainText(/Ballistic\s*\+\d/);
    await modes.nth(1).click();
    await expect(modes.nth(1)).toBeChecked();
    await page.keyboard.press('ArrowLeft');
    await expect(modes.first()).toBeChecked();
    await expect(modes.first()).toBeFocused();
    await rollDice(page);
    await openDrawer(page, 'Log');
    const entry = log(page).getByText(/Tiger I \(A\) shoots .* at T-34.*Hits/);
    await expect(entry).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();
    const text = await entry.innerText();
    const [saved] = await stored(page);
    await page.reload();
    await openDrawer(page, 'Log');
    await expect(entry).toHaveText(text);
    expect((await stored(page))[0].dice).toBe(saved.dice);
  });

  test('each weapon is given its target, and they are shot together', async ({ page }) => {
    await keepBattle(page, 'combat', [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [50, 10]), piece('1-1', T34!, [20, 34]), piece('1-2', RIFLES!, [26, 30])]);
    await page.goto('/battles/b1');
    await press(page, [20, 10]);
    const weapons = panel(page);
    const shoot = weapons.getByRole('button', { name: /^Shoot/ });
    const gun = weapons.getByRole('button', { name: /^1 x .*KwK 36/ });
    const machineGun = weapons.getByRole('button', { name: /^\d x MG/ }).first();
    await expect(gun).toContainText('Without target');
    await expect(weapons.locator('[data-aimed="true"]')).toHaveCount(0);
    await expect(shoot).toBeDisabled();

    // Without a weapon, an enemy is not a target yet.
    await press(page, [20, 34]);
    await expect(page.getByRole('alert').filter({ hasText: 'Choose a weapon, and then its target.' })).toBeVisible();
    await gun.click();
    await press(page, [20, 34]);
    await expect(gun).toContainText(/T-34.*67%/);
    await machineGun.click();
    await press(page, [20, 34]);
    await expect(page.getByRole('alert').filter({ hasText: 'It does nothing against armour.' })).toBeVisible();
    await press(page, [26, 30]);
    await expect(machineGun).toContainText('Red Army Rifle Squad');
    await expect(weapons.locator('[data-aimed="true"]')).toHaveCount(2);

    // The gunner fires both, so everything has a penalty. The other machine guns are free.
    const warning = weapons.getByText(/^It fires everything: -2 to hit/);
    await expect(warning).toBeVisible();
    await expect(gun).toContainText(/T-34.*33%/);
    await expect(weapons.getByText('Free with the main gun')).toHaveCount(2);

    // The targets are kept while looking at another unit, and can be taken away.
    await press(page, [50, 10]);
    await expect(panel(page, /^Wehrmacht/)).toBeVisible();
    await press(page, [20, 10]);
    await expect(shoot).toHaveText('Shoot with 2 weapons');
    await weapons.getByRole('button', { name: /^Remove the target of MG/ }).click();
    await expect(shoot).toHaveText('Shoot with 1 weapon');
    await expect(warning).toBeHidden();
    await expect(gun).toContainText(/T-34.*67%/);
    await machineGun.click();
    await press(page, [26, 30]);

    // The dialog can be moved, always inside the table.
    const before = (await weapons.boundingBox())!;
    await page.mouse.move(before.x + 60, before.y + 20);
    await page.mouse.down();
    await page.mouse.move(before.x - 100, before.y + 60, { steps: 4 });
    await page.mouse.up();
    expect(Math.round((await weapons.boundingBox())!.x)).not.toBe(Math.round(before.x));

    await shoot.click();
    await rollDice(page);
    await openDrawer(page, 'Log');
    await expect(log(page).getByText(/^Tiger I \(A\) shoots/)).toHaveCount(2);
    await expect(gun).toBeDisabled();
    await expect(gun).toContainText('This weapon has already been fired.');
    expect(await storedUnit(page, '0-1')).toMatchObject({ fired: [0, 1], fire: 'full' });
  });

  test('the chosen unit stands out, and units can be shown with photographs', async ({ page }) => {
    await keepBattle(page, 'combat', [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [50, 10]), piece('1-1', T34!, [20, 34]), piece('1-2', RIFLES!, [60, 34])]);
    await page.goto('/battles/b1');
    const dimmed = page.locator('[data-part^="unit:"][data-dimmed]');
    await expect(page.locator('[data-part^="unit:"]')).toHaveCount(4);
    await expect(dimmed).toHaveCount(0);
    await press(page, [20, 10]);
    // The enemies that it sees are not dimmed either, unless its sight is hidden.
    await expect(dimmed).toHaveCount(1);
    await page.getByRole('button', { name: /^Sight of the chosen unit/ }).click();
    await expect(dimmed).toHaveCount(3);
    await expect(page.locator('[data-part="unit:0-1"][data-dimmed]')).toHaveCount(0);
    // The enemies that the chosen weapon can shoot at are not dimmed.
    await page.getByRole('dialog').getByRole('button', { name: /KwK 36/ }).click();
    await expect(dimmed).toHaveCount(1);

    const photos = page.locator('[data-part^="unit:"] image');
    await expect(photos).toHaveCount(0);
    await page.getByRole('button', { name: 'Show photographs' }).click();
    await expect(photos).toHaveCount(4);
    await press(page, [20, 34]);
    await expect(page.getByRole('button', { name: 'Shoot with 1 weapon' })).toBeEnabled();
    const names = page.getByRole('button', { name: 'Names of the units' });
    await expect(page.locator('[data-name]')).toHaveCount(0);
    await names.click();
    await expect(page.locator('[data-name]')).toHaveCount(4);
    await page.reload();
    await expect(photos).toHaveCount(4);
    await expect(names).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-name]')).toHaveCount(4);
    await page.getByRole('button', { name: 'Show symbols' }).click();
    await expect(photos).toHaveCount(0);
  });

  test('a unit in command recovers better, and the dice and the log say why', async ({ page }) => {
    await keepBattle(page, 'combat', [piece('0-1', TIGER!, [60, 10]), piece('1-1', GRENADIERS!, [20, 30], { disorder: 2 }), piece('1-2', 'german-kompanietrupp', [30, 30], { hitPoints: 3, disorder: 0 })]);
    await page.goto('/battles/b1');
    await page.getByRole('button', { name: 'End turn' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Recovery' }).first()).toBeVisible();
    await expect(dialog.getByRole('group', { name: 'Modifiers', exact: true }).first()).toContainText('ommand');
    await dialog.getByRole('button', { name: 'Enter the results' }).click();
    const dice = dialog.getByRole('button', { name: /^Die \d+:/ });
    for (let count = await dice.count(); count > 0; count -= 1) await page.keyboard.press('2');
    await expect(dialog.getByRole('button', { name: 'Die 1: 2, passes' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Continue' }).click();
    // One die for its two points.
    await expect.poll(async () => (await storedUnit(page, '1-1')).disorder).toBe(1);
    await openDrawer(page, 'Log');
    await expect(log(page).getByText(/in command of Kompanietrupp/)).toBeVisible();
  });

  test('a command tank is told apart from the others of its model', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10], { command: 'company', number: 1 }), piece('0-2', TIGER!, [50, 10], { number: 2 }), piece('1-1', T34!, [60, 45])]);
    await page.goto('/battles/b1');
    await expect(page.locator('[data-command]')).toHaveCount(1);
    await expect(page.locator('[data-part="unit:0-1"] [data-command]')).toBeVisible();
    await press(page, [20, 10]);
    await expect(panel(page, 'Tiger I 1')).toContainText('Company HQ (24")');
    await press(page, [50, 10]);
    await expect(panel(page, 'Tiger I 2')).not.toContainText('Company HQ');
  });

  test('the command range is shown when it is asked for, and follows its unit', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', 'german-kompanietrupp', [20, 10], { hitPoints: 3 }), piece('0-2', TIGER!, [50, 10]), piece('1-1', T34!, [60, 45])]);
    await page.goto('/battles/b1');
    const aura = page.locator('[data-aura]');
    const button = page.getByRole('button', { name: 'Command range' });
    await expect(aura).toHaveCount(0);
    await expect(page.locator('[data-command]')).toHaveCount(1);
    await expect(page.getByRole('img', { name: /Kompanietrupp.*Company HQ \(24"\)/ })).toBeVisible();
    await button.click();
    await expect(aura).toHaveCount(1);
    await expect(aura.locator('circle').first()).toHaveAttribute('r', '24');
    await drag(page, [20, 10], [23, 10]);
    await expect.poll(async () => Number(await aura.locator('circle').first().getAttribute('cx'))).toBeCloseTo(23, 0);
    // The line does not get in the way of what is under it.
    await press(page, [50, 10]);
    await expect(panel(page)).toBeVisible();
    await page.reload();
    await expect(aura).toHaveCount(1);
    await button.click();
    await expect(aura).toHaveCount(0);
  });

  test('the player on watch decides before the battle goes on', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [36, 34], { watching: true }), piece('1-2', RIFLES!, [60, 45])]);
    await page.goto('/battles/b1');
    await press(page, [20, 10]);
    await page.keyboard.down('Shift');
    await press(page, [24, 10]);
    await page.keyboard.up('Shift');
    await page.getByRole('button', { name: 'Move', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Side B: Soviets is on watch' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go to actions' })).toBeDisabled();
    await page.getByRole('button', { name: 'Shoot', exact: true }).click();
    await expect(page.getByRole('group', { name: 'Modifiers', exact: true })).toContainText(/on watch.*-2/i);
    await rollDice(page);
    await expect(page.getByRole('heading', { name: /is on watch/ })).toBeHidden();
    await openDrawer(page, 'Log');
    await expect(log(page).getByText(/T-34.*\(B\) shoots/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();
  });

  test('a turn is played without a pointer', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [30, 10]), piece('1-1', T34!, [20, 34]), piece('1-2', RIFLES!, [60, 44])]);
    await page.goto('/battles/b1');
    const said = page.getByTestId('announcement');
    const enter = async (name: string | RegExp, within: Page | ReturnType<Page['getByRole']> = page) => {
      await within.getByRole('button', { name }).first().focus();
      await page.keyboard.press('Enter');
    };
    await enter(/^Units$/);
    await enter(/^Wehrmacht/, roster(page));
    for (const key of ['ArrowRight', 'ArrowRight', 'p', 'ArrowDown', 'ArrowDown']) await page.keyboard.press(key);
    await expect(said).toContainText(': 32, 12. 4"');
    await page.keyboard.press('m');
    await expect.poll(() => storedUnit(page, '0-2')).toMatchObject({ at: { x: 32, y: 12 }, pace: 'tactical' });
    await enter('Go to actions');
    await enter(/^Wehrmacht/, roster(page));
    await enter('Aim');
    await expect(said).toContainText('aim');
    await enter('Go to combat');
    await enter('Next unit');
    await enter(/KwK 36/, page.getByRole('dialog'));
    await enter(/T-34/, page.getByLabel('Targets'));
    await expect(said).toContainText('KwK 36 L/56: target T-34');
    await enter('Shoot with 1 weapon');
    const random = page.getByRole('button', { name: 'Roll at random' });
    await expect(random).toBeFocused();
    while (await random.isVisible()) {
      await page.keyboard.press('Enter');
      await expect(page.getByRole('button', { name: 'Continue' })).toBeFocused();
      await page.keyboard.press('Enter');
    }
    await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(said).toContainText(/Tiger I \(A\) shoots .*Hits: \d/);
    await enter('End turn');
    if (await random.isVisible()) await rollDice(page);
    await expect(page.getByRole('heading', { name: /Side B: Soviets/ })).toBeVisible();
    await expect(phase(page)).toHaveText(/Command/);
  });

  test('the dice can be entered by hand, and are shown as faces', async ({ page }) => {
    await keepBattle(page, 'combat', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [20, 34], { angle: 0 }), piece('1-2', RIFLES!, [60, 34])]);
    await page.goto('/battles/b1');
    await press(page, [20, 10]);
    await page.getByRole('dialog').getByRole('button', { name: /KwK 36/ }).click();
    await press(page, [20, 34]);
    const shoot = page.getByRole('button', { name: 'Shoot with 1 weapon' });
    await shoot.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Shots' })).toBeVisible();
    await expect(dialog.getByText(/KwK 36.* at T-34/)).toBeVisible();

    // Before rolling, it can be left.
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    expect((await storedUnit(page, '0-1')).fired).toEqual([]);
    await shoot.click();
    await expect(dialog.getByText('Total bonus').first()).toBeVisible();
    // Modifiers of the rulebook are added before rolling.
    const added = dialog.getByRole('group', { name: 'Modifiers', exact: true }).getByText('aimed (added)');
    const aimed = dialog.getByRole('button', { name: /^Aimed/ });
    await aimed.click();
    await expect(added).toBeVisible();
    await dialog.getByRole('button', { name: /^Light smoke/ }).click();
    await dialog.getByRole('button', { name: /^Heavy smoke/ }).click();
    await expect(dialog.getByRole('button', { name: /^Light smoke/ })).toHaveAttribute('aria-pressed', 'false');
    await dialog.getByRole('button', { name: /^Heavy smoke/ }).click();
    await aimed.click();
    await expect(added).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Enter the results' }).click();
    await expect(dialog.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await dialog.getByRole('button', { name: '1', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Die 1: 1, fails' })).toBeVisible();
    await expect(dialog.getByText('0 of 1 pass')).toBeVisible();
    // A mistake is corrected, also with the keys.
    await page.keyboard.press('5');
    await expect(dialog.getByRole('button', { name: 'Die 1: 5, passes' }).locator('[data-face="5"]')).toBeVisible();
    await dialog.getByRole('button', { name: 'Continue' }).click();

    // The hit on the side rolls to go through, and what is left cannot be avoided.
    await expect(dialog.getByRole('heading', { name: 'Penetration', exact: true })).toBeVisible();
    await expect(dialog.getByRole('group', { name: 'Modifiers', exact: true })).toContainText('fixed value of the roll');
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Enter the results' }).click();
    await page.keyboard.press('4');
    await expect(dialog.getByRole('button', { name: 'Die 1: 4, passes' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Continue' }).click();
    await expect(dialog.getByRole('heading', { name: 'Damage' })).toBeVisible();
    // What has been rolled before is still there.
    const steps = dialog.getByRole('list', { name: 'Steps of the roll' }).locator('> li');
    await expect(steps).toHaveCount(3);
    await expect(steps.first().getByRole('img', { name: '5, passes' })).toBeVisible();
    await expect(steps.last()).toContainText(/It penetrates by \+\d+/);
    await expect(dialog.getByRole('group', { name: 'Penetration against armour' })).toContainText(/Armour|armour/);
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await dialog.getByRole('button', { name: 'Roll at random' }).click();
    await expect(dialog.getByRole('button', { name: /^Die 1: [1-6]$/ })).toBeVisible();
    await dialog.getByRole('button', { name: 'Reroll all' }).click();
    // With every die rolled again, the old results are no help.
    await expect(dialog.getByText(/before:/)).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Continue' }).click();
    if (await page.getByRole('button', { name: 'Roll at random' }).isVisible()) {
      await page.getByRole('button', { name: 'Roll at random' }).click();
      await dialog.getByRole('button', { name: 'Continue' }).click();
    }
    // The end tells what the attack has done, already saved.
    await expect(dialog.getByRole('heading', { name: 'Result' })).toBeVisible();
    await expect(dialog.getByText('1 hit.')).toBeVisible();
    expect((await storedUnit(page, '0-1')).fired).toEqual([0]);
    await dialog.getByRole('button', { name: 'Close' }).click();
    await openDrawer(page, 'Log');
    await expect(log(page).getByText(/Tiger I \(A\) shoots .* 5\b/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();
  });

  for (const { kind, damage, sum, lost, left } of [
    { kind: 'normal', damage: '1', sum: /D3: half of the die/, lost: '5', left: { hitPoints: 3, disorder: 2 } },
    { kind: 'critical', damage: '6', sum: /critical damage/i, lost: '1', left: { hitPoints: 3, disorder: 3 } },
  ]) {
    test(`${kind} damage rolls its hit points, and the log says what it takes`, async ({ page }) => {
      await keepBattle(page, 'combat', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [20, 34])]);
      await page.goto('/battles/b1');
      await press(page, [20, 10]);
      await page.getByRole('dialog').getByRole('button', { name: /^1 x .*KwK/ }).click();
      await press(page, [20, 34]);
      await page.getByRole('button', { name: 'Shoot with 1 weapon' }).click();
      const dialog = page.getByRole('dialog').filter({ has: page.getByRole('list', { name: 'Steps of the roll' }) });
      const enter = async (step: string, value: string) => {
        await expect(dialog.getByRole('heading', { name: step, exact: true })).toBeVisible();
        await dialog.getByRole('button', { name: 'Enter the results' }).press('Enter');
        await page.keyboard.press(value);
        await page.keyboard.press('Enter');
      };
      await enter('Shots', '4');
      await enter('Penetration', '6');
      await enter('Damage', damage);
      await expect(dialog.getByText(sum).first()).toBeVisible();
      await enter('Hit points lost', lost);
      await expect.poll(async () => storedUnit(page, '1-1')).toMatchObject(left);
      await dialog.getByRole('button', { name: 'Close' }).click();
      await openDrawer(page, 'Log');
      await expect(log(page).getByText(`Hit points lost: 4. Organisation lost: ${left.disorder}.`)).toBeVisible();
      await expect(log(page).getByText(/Critical hit/)).toHaveCount(kind === 'critical' ? 1 : 0);
    });
  }

  test('cover saves casualties in its own step, without a pointer', async ({ page }) => {
    const woods = { id: 'w', kind: 'woods', x: 34, y: 24, width: 6, height: 6, angle: 0 };
    await keepBattle(page, 'combat', [piece('0-1', GRENADIERS!, [10, 24]), piece('1-1', RIFLES!, [34, 24]), piece('1-2', RIFLES!, [34, 4])], {
      map: { ...river, name: 'Empty', savedAt: '', elements: [woods] },
    });
    await page.goto('/battles/b1');
    const dialog = page.getByRole('dialog').filter({ has: page.getByRole('list', { name: 'Steps of the roll' }) });
    const modifiers = dialog.getByRole('group', { name: 'Modifiers', exact: true });
    const step = (name: string) => dialog.getByRole('heading', { name, exact: true });
    const shootAt = async (weapon: RegExp, target: [number, number]) => {
      await press(page, [10, 24]);
      await page.getByRole('dialog').getByRole('button', { name: weapon }).click();
      await press(page, target);
      await page.getByRole('button', { name: 'Shoot with 1 weapon' }).click();
      await expect(dialog).toBeVisible();
    };
    /** Gives the same result to every die of a step, with the keys. */
    const enterAll = async (value: string) => {
      await dialog.getByRole('button', { name: 'Enter the results' }).press('Enter');
      const count = await dialog.getByRole('button', { name: /^Die \d+:/ }).count();
      for (let die = 0; die < count; die += 1) await page.keyboard.press(value);
      await expect(dialog.getByRole('button', { name: 'Continue' })).toBeFocused();
      await page.keyboard.press('Enter');
      return count;
    };

    await shootAt(/^\d x .*98k/, [34, 24]);
    await expect(modifiers).toContainText(/cover/);
    await expect(dialog.getByRole('button', { name: /^Exposed target/ })).toBeVisible();
    // The cover comes from the table, and the players can choose another one, also with the arrows.
    const covers = dialog.getByRole('radiogroup', { name: 'Cover of the target' }).getByRole('radio');
    const stage = dialog.getByRole('list', { name: 'Phases of the attack' }).locator('[aria-current="step"]');
    const light = covers.filter({ hasText: 'Light cover' });
    await expect(light).toBeChecked();
    await expect(light).toContainText('table');
    await covers.filter({ hasText: 'Heavy cover' }).click();
    await expect(modifiers).toContainText('-4');
    await page.keyboard.press('ArrowRight');
    await expect(covers.last()).toBeChecked();
    await expect(covers.last()).toBeFocused();
    await expect(modifiers).toContainText('-6');
    await light.click();
    await expect(modifiers).toContainText('-2');
    await expect(stage).toContainText('To hit');
    await enterAll('6');
    await expect(step('Extra dice of the sixes')).toBeVisible();
    // A 1 is not enough after the 6.
    await expect(dialog.getByText('The die needs 2 or more: 8 of the target, with +6 for the shooter.')).toBeVisible();
    await enterAll('5');
    await expect(step('Suppression')).toBeVisible();
    await expect(stage).toContainText('Organisation');
    await expect(dialog.getByRole('radio')).toHaveCount(0);
    // The first check finds the squad intact, so it is not a casualty.
    const casualties = (await enterAll('1')) - 1;
    await expect(step('Cover save')).toBeVisible();
    await expect(stage).toContainText('Casualties');
    await expect(dialog.getByText('The die needs 3 or more: 3 of the cover, with 0.')).toBeVisible();
    expect(await enterAll('3')).toBe(casualties);
    await expect(dialog.getByText(new RegExp(`Saves of 3\\+: .* Cover avoids ${casualties} casualties`))).toBeVisible();
    await page.keyboard.press('Enter');
    expect(await storedUnit(page, '1-1')).toMatchObject({ hitPoints: 6, disorder: 6 });
    await openDrawer(page, 'Log');
    await expect(log(page).getByText(/Saves of 3\+/)).toBeVisible();
    await log(page).locator('..').getByRole('button', { name: 'Close' }).click();

    // In the open, the bonus of the machine gun is explained and nothing else can be added for it.
    await shootAt(/^\d x MG/, [34, 4]);
    await expect(modifiers).toContainText(/target in the open/i);
    await expect(modifiers).toContainText('Infantry without cover.');
    const modes = dialog.getByRole('radiogroup', { name: /how it shoots/ }).getByRole('radio');
    await expect(modes.filter({ hasText: 'Support' }).first()).toContainText(/target in the open \+5/i);
    await expect(modes.filter({ hasText: 'Precision' })).toContainText(/target in the open \+2/i);
    await expect(dialog.getByRole('button', { name: /^Exposed target/ })).toHaveCount(0);
  });

  test('conceding has to be confirmed, and shows the result', async ({ page }) => {
    await keepBattle(page, 'combat', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [20, 34])]);
    await page.goto('/battles/b1');
    await page.getByRole('button', { name: 'Concede' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('heading', { name: /wins/ })).toBeHidden();
    await page.getByRole('button', { name: 'Concede' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Concede' }).click();
    await expect(page.getByRole('heading', { name: 'Side B: Soviets wins' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'End turn' })).toBeHidden();
  });

  test('a step that cannot be saved is reported and stays on the screen', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [20, 34])], { rulesetVersion: '0.0.1' });
    await page.goto('/battles/b1');
    await expect(page.getByText('The rules have changed since this battle started.', { exact: false })).toBeVisible();
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new Error('full');
      };
    });
    await page.getByRole('button', { name: 'Go to actions' }).click();
    await expect(page.getByText('The last step could not be saved', { exact: false })).toBeVisible();
    await expect(phase(page)).toHaveText(/Actions/);
  });
});

test('battles of a newer version are kept until they are discarded', async ({ page }) => {
  const newer = { _version: 99, battles: [{ secret: true }] };
  await keep(page, BATTLES_KEY, newer);
  await page.goto('/battles');
  await expect(page.getByText('The saved battles are from another version', { exact: false })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'New battle' })).toBeHidden();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  expect(JSON.parse(readFileSync(await (await download).path(), 'utf8'))).toEqual(newer);
  await page.getByRole('button', { name: 'Discard' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Discard' }).click();
  await expect(page.getByRole('heading', { name: 'New battle' })).toBeVisible();
  expect(await stored(page)).toEqual([]);
});

test('a phone shows a battle without playing it, and can delete it', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'only on a phone');
  await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [20, 34], { disorder: 2 })], { log: [{ type: 'turn', side: 0, turn: 1 }] });
  await page.goto('/battles/b1');
  await expect(page.getByText('To play, open the battle on a larger screen.')).toBeVisible();
  await expect(page.getByRole('img', { name: /Side B\. T-34.*Organisation lost 2/ })).toBeVisible();
  await expect(log(page).getByText('Turn 1. Side A: Germans')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Go to actions' })).toBeHidden();
  await roster(page).getByRole('button', { name: /^Tiger I/ }).click();
  await expect(page.getByRole('button', { name: 'Tactical' })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.getByRole('link', { name: 'All battles' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('You have no battles yet.')).toBeVisible();
});
