/**
 * Battles: preparing them, playing them with the pointer and the keyboard, and keeping them.
 */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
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
  await table.scrollIntoViewIfNeeded();
  const box = (await table.boundingBox())!;
  const inch = box.width / 75;
  return [box.x + (x + 1.5) * inch, box.y + (y + 1.5) * inch];
}
const press = async (page: Page, at: [number, number]) => page.mouse.click(...(await spot(page, at)));
async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...(await spot(page, from)));
  await page.mouse.down();
  await page.mouse.move(...(await spot(page, to)), { steps: 5 });
  await page.mouse.up();
}
const roster = (page: Page) => page.getByRole('region', { name: 'Units' });
const log = (page: Page) => page.getByRole('region', { name: 'Log' });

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
      army('a', 'Kampfgruppe', 'german', [[TIGER!, 1], [GRENADIERS!, 2], ['german-medium-mortar-team', 1]]),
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
    await expect(log(page).getByText(/^Initiative: .*It goes to Side/)).toBeVisible();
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
    await expect(page.getByRole('heading', { name: /^Turn 1 of 8 · Command/ })).toBeVisible();
    const [saved] = await stored(page);
    expect(saved.units).toHaveLength(5);
    expect(saved.units.every((unit: { at?: unknown }) => unit.at)).toBe(true);

    // The battle goes on with its units although its list is gone.
    await page.evaluate((key) => localStorage.removeItem(key), ARMIES_KEY);
    await page.goto('/battles');
    await page.getByRole('link', { name: 'Continue' }).click();
    await expect(roster(page).getByRole('button', { name: /^Tiger I/ })).toBeVisible();
  });

  test('units are dragged from the list and on the table, one by one', async ({ page }) => {
    await keepBattle(page, 'deployment', [piece('0-1', TIGER!), piece('0-2', GRENADIERS!), piece('1-1', T34!)]);
    await page.goto('/battles/b1');
    const available = page.getByRole('region', { name: 'Available units' });
    const card = available.getByRole('button', { name: 'Tiger I' });
    const dragCard = async (to: [number, number]) => {
      const target = await spot(page, to);
      const box = (await card.boundingBox())!;
      await page.mouse.move(box.x + 40, box.y + 20);
      await page.mouse.down();
      await page.mouse.move(box.x - 40, box.y + 30, { steps: 3 });
      await page.mouse.move(...target, { steps: 5 });
      await page.mouse.up();
    };
    const place = async () => { const { at } = await storedUnit(page, '0-1'); return at && [Math.round(at.x), Math.round(at.y)]; };
    await dragCard([20, 24]);
    await expect(page.getByRole('alert').filter({ hasText: 'It is outside its deployment zone.' })).toBeVisible();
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
    await expect(page.getByRole('heading', { name: 'Deployment · Side B: Soviets' })).toBeVisible();
    await available.getByRole('button', { name: /T-34/ }).focus();
    for (const key of ['Enter', 'ArrowUp', 'm']) await page.keyboard.press(key);
    await expect(page.getByRole('heading', { name: 'Deployment · Side A: Germans' })).toBeVisible();
    // What is confirmed stays where it is.
    await drag(page, [30, 8], [40, 8]);
    expect(await place()).toEqual([30, 8]);
  });

  test('a zone is chosen on the table', async ({ page }) => {
    await keepBattle(page, 'zone', [piece('0-1', TIGER!), piece('1-1', T34!)]);
    await page.goto('/battles/b1');
    await press(page, [36, 45]);
    await expect(page.getByRole('heading', { name: 'Deployment · Side A: Germans' })).toBeVisible();
    expect((await stored(page))[0].map.zones).toEqual([river.zones[1], river.zones[0]]);
  });

  test('a unit follows a path, and its movement is undone', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', GRENADIERS!, [20, 10]), piece('0-2', TIGER!, [50, 10]), piece('1-1', T34!, [60, 45])]);
    await page.goto('/battles/b1');
    await press(page, [20, 10]);
    await press(page, [22, 13]);
    await page.keyboard.down('Shift');
    await press(page, [24, 13]);
    await page.keyboard.up('Shift');
    await expect(page.getByText(/^Goes 5\.\d" and uses/)).toBeVisible();
    await page.getByRole('button', { name: 'Move', exact: true }).click();
    await expect.poll(async () => Math.round((await storedUnit(page, '0-1')).at.x)).toBe(24);
    await expect(log(page).getByText(/moves 5/)).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(async () => (await storedUnit(page, '0-1')).at).toEqual({ x: 20, y: 10 });
    await expect(log(page).getByText('Nothing has happened yet.')).toBeVisible();

    await press(page, [20, 40]);
    await expect(page.getByRole('alert').filter({ hasText: 'It cannot get there.' })).toBeVisible();
    await press(page, [50, 10]);
    await press(page, [50, 30]);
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
    await expect(rules).toContainText('8.8 cm KwK 36');
    await expect(rules).toContainText('Armour Profile');
    const tactical = await zone.locator('path').first().getAttribute('d');
    await page.getByRole('button', { name: 'Cruise' }).click();
    await expect(zone.locator('path').first()).not.toHaveAttribute('d', tactical!);

    // A key inside the dialog of a rule does nothing on the table.
    await rules.getByRole('button').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('n');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(rules).toContainText('Tiger I');

    // Escape leaves it where it was, and so does a place out of its zone.
    const start = { x: 20, y: 10 };
    await page.mouse.move(...(await spot(page, [20, 10])));
    await page.mouse.down();
    await page.mouse.move(...(await spot(page, [22, 12])), { steps: 4 });
    await expect(page.getByText(/^Goes 2\.\d" and uses/)).toBeVisible();
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await drag(page, [20, 10], [20, 44]);
    await expect(page.getByRole('alert').filter({ hasText: 'It cannot get there.' })).toBeVisible();
    expect((await storedUnit(page, '0-1')).at).toEqual(start);

    await drag(page, [20, 10], [27, 10]);
    await expect.poll(async () => { const { at } = await storedUnit(page, '0-1'); return [Math.round(at.x), Math.round(at.y)]; }).toEqual([27, 10]);
    await expect(zone).toHaveCount(0);
    // What has moved cannot be dragged again, but it can be undone.
    await drag(page, [27, 10], [30, 10]);
    expect(Math.round((await storedUnit(page, '0-1')).at.x)).toBe(27);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(async () => (await storedUnit(page, '0-1')).at).toEqual(start);

    // Without choosing it before, and with the rules of any unit.
    await drag(page, [50, 10], [52, 12]);
    await expect.poll(async () => (await storedUnit(page, '0-2')).pace).toBe('cruise');
    await press(page, [60, 45]);
    await expect(rules).toContainText('T-34');
  });

  test('a shot shows its chance before, and is the same after reloading', async ({ page }) => {
    const units = [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [30, 10]), piece('1-1', T34!, [20, 34]), piece('1-2', RIFLES!, [60, 34])];
    await keepBattle(page, 'combat', units, {
      map: { ...river, name: 'Empty', savedAt: '', elements: [{ id: 'h', kind: 'building', x: 40, y: 22, width: 6, height: 6, angle: 0 }] },
    });
    await page.goto('/battles/b1');
    await press(page, [20, 10]);
    const targets = page.getByLabel('Targets');
    await expect(targets.getByRole('button', { name: /Rifle/ })).toContainText('Building blocks the sight.');
    await press(page, [20, 34]);
    await expect(page.getByText('24", 83% to hit')).toHaveCount(2);
    await expect(page.getByText('Penetration 12 against armour 9 (front)')).toBeVisible();
    await page.getByRole('button', { name: 'Shoot' }).click();
    const entry = log(page).getByText(/Tiger I \(A\) shoots .* at T-34.*Hits/);
    await expect(entry).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
    const text = await entry.innerText();
    const [saved] = await stored(page);
    await page.reload();
    await expect(entry).toHaveText(text);
    expect((await stored(page))[0].dice).toBe(saved.dice);
  });

  test('the player on watch decides before the battle goes on', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('1-1', T34!, [36, 34], { watching: true }), piece('1-2', RIFLES!, [60, 45])]);
    await page.goto('/battles/b1');
    await press(page, [20, 10]);
    await press(page, [24, 10]);
    await page.getByRole('button', { name: 'Move', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Side B: Soviets is on watch' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go to actions' })).toBeDisabled();
    await expect(page.getByText(/on watch -2/)).toBeVisible();
    await page.getByRole('button', { name: 'Shoot', exact: true }).click();
    await expect(page.getByRole('heading', { name: /is on watch/ })).toBeHidden();
    await expect(log(page).getByText(/T-34.*\(B\) shoots/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  });

  test('a turn is played without a pointer', async ({ page }) => {
    await keepBattle(page, 'movement', [piece('0-1', TIGER!, [20, 10]), piece('0-2', GRENADIERS!, [30, 10]), piece('1-1', T34!, [20, 34]), piece('1-2', RIFLES!, [60, 44])]);
    await page.goto('/battles/b1');
    const said = page.getByTestId('announcement');
    const enter = async (name: string | RegExp, within: Page | ReturnType<Page['getByRole']> = page) => {
      await within.getByRole('button', { name }).first().focus();
      await page.keyboard.press('Enter');
    };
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
    await enter(/T-34/, page.getByLabel('Targets'));
    await enter('Shoot');
    await expect(said).toContainText(/Tiger I \(A\) shoots .*Hits: \d/);
    await enter('End turn');
    await expect(page.getByRole('heading', { name: /Command · Side B: Soviets/ })).toBeVisible();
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
    await expect(page.getByRole('heading', { name: /Actions/ })).toBeVisible();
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
