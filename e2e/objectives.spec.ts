/**
 * Objectives of a battle: choosing them with the map, their control and range on the table, and the points of both sides.
 */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { ARMIES_KEY, expect, test } from './fixtures';

const BATTLES_KEY = 'aow:battles';
const [TIGER, T34, GRENADIERS, RIFLES] = ['german-tiger-i', 'soviet-union-t-34-76-1942', 'german-wehrmacht-grenadier-squad', 'soviet-union-rifle-squad'] as const;
const fields = JSON.parse(readFileSync('src/data/maps/open-fields.json', 'utf8'));
const { version } = JSON.parse(readFileSync('src/data/ruleset.json', 'utf8'));
const HIT_POINTS: Record<string, number> = { [TIGER]: 11, [T34]: 7, [GRENADIERS]: 6, [RIFLES]: 6 };

const keep = (page: Page, key: string, value: unknown) =>
  page.addInitScript(([name, text]) => {
    if (!localStorage.getItem(name!)) localStorage.setItem(name!, text!);
  }, [key, JSON.stringify(value)]);
const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.battles?.[0], BATTLES_KEY);

const piece = (id: string, unitId: string, at: [number, number], extra = {}) => ({
  id, unitId, side: Number(id[0]), status: 'ready', at: { x: at[0], y: at[1] }, angle: id[0] === '0' ? 90 : 270, hitPoints: HIT_POINTS[unitId],
  casualties: 0, disorder: 0, shaken: false, bloodied: false, alarmed: false, failedRecovery: 0, watching: false, dugIn: false,
  fired: [], used: {}, jammed: {}, ...extra,
});
const keepBattle = (page: Page, extra = {}) => keep(page, BATTLES_KEY, { _version: 8, battles: [{
  id: 'b1', map: { ...fields, name: 'Fields', savedAt: '' }, forces: [{ name: 'Germans', cost: 100 }, { name: 'Soviets', cost: 100 }],
  units: [piece('0-1', TIGER, [14, 22]), piece('0-2', GRENADIERS, [36, 20]), piece('1-1', T34, [37, 28]), piece('1-2', RIFLES, [58, 26]), piece('1-3', RIFLES, [60, 24])],
  objectives: [{ id: '1', x: 14.4, y: 24 }, { id: '2', x: 36, y: 24 }, { id: '3', x: 57.6, y: 24 }], held: [0, 1, 1], turns: 4,
  first: 0, active: 0, phase: 'combat', playerTurn: 1, dice: 5, log: [{ type: 'turn', side: 0, turn: 1 }], rulesetVersion: version, savedAt: '', ...extra,
}] });
const objective = (page: Page, number: number) => page.locator(`[data-objective="${number}"]`);

test('the points and the objectives are seen, also on a small screen', async ({ page }) => {
  await keepBattle(page, { log: [{ type: 'turn', side: 0, turn: 1 }, { type: 'score', side: 0, points: 10, reason: 'command', objectives: ['1'] }] });
  await page.goto('/battles/b1');
  await expect(objective(page, 1)).toHaveAttribute('data-control', 'A');
  await expect(objective(page, 2)).toHaveAttribute('data-control', 'none');
  await expect(objective(page, 3)).toHaveAttribute('data-control', 'B');
  await page.getByRole('button', { name: 'Score: side A 10, side B 0' }).click();
  await expect(page.getByRole('dialog', { name: 'Score' })).toContainText('Objective 3: Side B: Soviets');
});

test.describe('on a large screen', () => {
  test.skip(({ isMobile }) => isMobile, 'needs a large screen');

  test('the layout and the turns are chosen with the map', async ({ page }) => {
    const army = (id: string, name: string, faction: string, unitId: string) => ({
      id, name, mode: 'free', armyTypeId: 'regular', faction, savedAt: '', rulesetVersion: version,
      nodes: [
        { id: 'root', kind: 'army', label: name, parentId: null }, { id: 'company', kind: 'company', label: '', parentId: 'root' },
        { id: 'u', kind: 'unit', label: '', parentId: 'company', unitId, quantity: 1 },
      ],
    });
    await keep(page, ARMIES_KEY, { _version: 5, armies: [army('a', 'Germans', 'german', TIGER), army('b', 'Soviets', 'soviet-union', T34)] });
    await page.goto('/battles');
    await expect(page.locator('[data-objective]')).toHaveCount(3);
    for (const [label, name] of [['Objectives', /^Four sectors/], ['Turns', '4 turns for each side'], ['List of side A', 'Germans'], ['List of side B', 'Soviets']] as const) {
      await page.getByRole('combobox', { name: label }).click();
      await page.getByRole('option', { name }).click();
    }
    await expect(page.locator('[data-objective]')).toHaveCount(4);
    await page.getByRole('button', { name: 'Start the battle' }).click();
    await expect(page.getByRole('button', { name: 'Score: side A 0, side B 0' })).toBeVisible();
    expect(await saved(page)).toMatchObject({ turns: 4, objectives: [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }] });
  });

  test('sides score, and it stays after reloading', async ({ page }) => {
    await keepBattle(page);
    await page.goto('/battles/b1');
    await page.getByRole('button', { name: 'End turn' }).click();
    // A holds the first one, and disputes the second. B still has the third when its turn starts.
    const board = page.getByRole('button', { name: 'Score: side A 8, side B 10' });
    await expect(board).toBeVisible();
    await expect(page.getByTestId('announcement')).toContainText('Side A: Germans scores 5 for disputing with the rival: objective 2.');
    await page.reload();
    await board.click();
    const row = page.getByRole('table', { name: 'Score' }).getByRole('row', { name: /^1 / });
    await expect(row).toHaveText('180100');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: /^Turn 1 of 4 · Side B/ })).toBeVisible();
  });

  test('the range is hidden, and it is remembered', async ({ page }) => {
    await keepBattle(page);
    await page.goto('/battles/b1');
    const ranges = page.locator('[data-objective] [data-part="range"]');
    await expect(ranges).toHaveCount(3);
    const button = page.getByRole('button', { name: 'Range of the objectives' });
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await button.click();
    await expect(ranges).toHaveCount(0);
    await page.reload();
    await expect(objective(page, 1)).toBeVisible();
    await expect(ranges).toHaveCount(0);
  });

  test('the objectives are hidden with their range, and it is remembered', async ({ page }) => {
    await keepBattle(page);
    await page.goto('/battles/b1');
    const marks = page.locator('[data-objective]');
    const button = page.getByRole('button', { name: 'Objectives', exact: true });
    const range = page.getByRole('button', { name: 'Range of the objectives' });
    await expect(marks).toHaveCount(3);
    await button.click();
    await expect(marks).toHaveCount(0);
    await expect(range).toBeDisabled();
    await page.reload();
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(marks).toHaveCount(0);
    await button.click();
    await expect(marks.locator('[data-part="range"]')).toHaveCount(3);
  });

  test('the control changes when a unit arrives, and the result has the points', async ({ page }) => {
    await keepBattle(page, { phase: 'movement', units: [piece('0-1', TIGER, [36, 8]), piece('1-1', T34, [70, 44])], held: [null, null, null] });
    await page.goto('/battles/b1');
    await expect(objective(page, 2)).toHaveAttribute('data-control', 'none');
    const unit = page.locator('[data-part="unit:0-1"]').first();
    const from = (await unit.boundingBox())!;
    const to = (await objective(page, 2).locator('circle').last().boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y - 20, { steps: 8 });
    await page.mouse.up();
    const isThere = async () => { const { at } = (await saved(page)).units[0]; return Math.hypot(at.x - 36, at.y - 24) <= 6; };
    await expect.poll(async () => (await saved(page)).units[0].pace).toBeTruthy();
    await expect(objective(page, 2)).toHaveAttribute('data-control', (await isThere()) ? 'A' : 'none');
    await page.getByRole('button', { name: 'Concede' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Concede' }).click();
    await expect(page.getByRole('region', { name: /Side B: Soviets wins/ })).toContainText('Side A: Germans has 0 points.');
  });
});
