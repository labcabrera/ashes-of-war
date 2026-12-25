/**
 * Battles against the computer: its turn, the dice of each side, pausing, going on after reloading, and taking over its side.
 */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { ARMIES_KEY, expect, test } from './fixtures';

const BATTLES_KEY = 'aow:battles';
const [TIGER, T34, GRENADIERS, RIFLES] = ['german-tiger-i', 'soviet-union-t-34-76-1942', 'german-wehrmacht-grenadier-squad', 'soviet-union-rifle-squad'] as const;
const river = JSON.parse(readFileSync('src/data/maps/river-crossing.json', 'utf8'));
const { version } = JSON.parse(readFileSync('src/data/ruleset.json', 'utf8'));
const HIT_POINTS: Record<string, number> = { [TIGER]: 11, [T34]: 7, [GRENADIERS]: 6, [RIFLES]: 6 };

const keep = (page: Page, key: string, value: unknown) =>
  page.addInitScript(([name, text]) => {
    if (!localStorage.getItem(name!)) localStorage.setItem(name!, text!);
  }, [key, JSON.stringify(value)]);
const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.battles?.[0], BATTLES_KEY);
const setSpeed = (page: Page, computerSpeed: 'slow' | 'normal' | 'fast') => keep(page, 'aow:display-settings', { computerSpeed });

const piece = (id: string, unitId: string, at: [number, number], extra = {}) => ({
  id, unitId, side: Number(id[0]), status: 'ready', at: { x: at[0], y: at[1] }, angle: id[0] === '0' ? 90 : 270, hitPoints: HIT_POINTS[unitId],
  casualties: 0, disorder: 0, shaken: false, bloodied: false, alarmed: false, failedRecovery: 0, watching: false, dugIn: false,
  fired: [], used: {}, jammed: {}, ...extra,
});
/** The player has side A, and the computer side B. */
const keepBattle = (page: Page, phase: string, active: 0 | 1, units: unknown[], extra = {}) => keep(page, BATTLES_KEY, { _version: 7, battles: [{
  id: 'b1', map: { ...river, name: 'Empty', savedAt: '', elements: [] },
  forces: [{ name: 'Germans', cost: 500 }, { name: 'Soviets', cost: 500, computer: { level: 'normal' } }],
  units, first: 0, active, phase, playerTurn: active + 1, dice: 5, log: [], rulesetVersion: version, savedAt: '', ...extra,
}] });

const roll = (page: Page) => page.getByRole('button', { name: 'Roll at random' });
const controls = (page: Page) => page.getByRole('group', { name: 'Turn of the computer' });

test.skip(({ isMobile }) => isMobile, 'needs a large screen');

test('a whole battle is played against the computer', async ({ page }) => {
  test.setTimeout(150_000);
  await setSpeed(page, 'fast');
  const army = (id: string, name: string, faction: string, units: string[]) => ({
    id, name, mode: 'free', armyTypeId: 'regular', faction, savedAt: '', rulesetVersion: version,
    nodes: [
      { id: 'root', kind: 'army', label: name, parentId: null },
      { id: 'company', kind: 'company', label: '', parentId: 'root' },
      ...units.map((unitId, index) => ({ id: `u${index}`, kind: 'unit', label: '', parentId: 'company', unitId, quantity: 1 })),
    ],
  });
  await keep(page, ARMIES_KEY, { _version: 5, armies: [army('a', 'Kampfgruppe', 'german', [TIGER, GRENADIERS]), army('b', 'Rifles', 'soviet-union', [T34, T34, RIFLES])] });
  await page.goto('/battles');
  const choose = async (label: string, option: string) => {
    await page.getByRole('combobox', { name: label }).click();
    await page.getByRole('option', { name: option }).click();
  };
  await choose('List of side A', 'Kampfgruppe');
  await choose('List of side B', 'Rifles');
  // Only one side can be of the computer.
  await choose('Who plays side A', 'Computer, easy level');
  await choose('Who plays side B', 'Computer, normal level');
  await expect(page.getByRole('combobox', { name: 'Who plays side A' })).toHaveText('A person');
  await page.getByRole('button', { name: 'Start the battle' }).click();

  await page.getByRole('button', { name: 'Roll the dice' }).click();
  await roll(page).click();
  // The other die is of the computer.
  await expect(page.getByRole('dialog').getByRole('button', { name: /^Die \d/ })).toHaveCount(1);

  const next = page.getByRole('button', { name: /^(Confirm and pass|Go to movement|Go to actions|Go to combat|End turn|Continue|Close)$/ }).or(roll(page)).or(page.getByRole('button', { name: /^Zone 1/ })).or(page.getByRole('button', { name: 'Deploy all of mine' })).or(page.getByRole('button', { name: 'Do not shoot' }));
  const result = page.getByRole('region', { name: /wins|draw/i });
  const isPressed = async () => {
    for (const button of await next.all()) {
      if (await button.isVisible() && await button.isEnabled()) {
        await button.click({ timeout: 1000 }).catch(() => undefined);
        return;
      }
    }
  };
  await expect(async () => {
    await isPressed();
    expect((await saved(page)).phase).toBe('finished');
  }).toPass({ timeout: 140_000, intervals: [50] });
  await expect(result).toBeVisible();
  const { log, units } = await saved(page);
  expect(log.some(({ type, unit }: { type: string; unit?: string }) => type === 'move' && unit?.startsWith('1-'))).toBe(true);
  expect(units.every(({ status, at }: { status: string; at?: unknown }) => status !== 'ready' || at)).toBe(true);
});

const FIRE = [piece('0-1', GRENADIERS, [30, 20], { dugIn: true }), piece('0-2', GRENADIERS, [30, 26], { dugIn: true }), piece('1-1', T34, [44, 22]), piece('1-2', RIFLES, [44, 30])];

test('the computer rolls to hit, and the player rolls the checks of their units', async ({ page }) => {
  await setSpeed(page, 'fast');
  await keepBattle(page, 'combat', 1, FIRE);
  await page.goto('/battles/b1');
  const dialog = page.getByRole('dialog').filter({ has: page.getByRole('list', { name: 'Steps of the roll' }) });
  await expect(roll(page)).toBeVisible();
  await expect(dialog.getByRole('heading', { name: /^The computer shoots: / })).toBeVisible();
  // What the computer has rolled is already there, and the attack cannot be left nor changed.
  await expect(dialog.getByRole('listitem').first()).toContainText('To hitdone');
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(roll(page)).toBeVisible();

  // Real dice, with the keyboard.
  await page.getByRole('button', { name: 'Enter the results' }).click();
  const dice = await dialog.getByRole('button', { name: /^Die \d/ }).count();
  for (let index = 0; index < dice; index += 1) await page.keyboard.press('1');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(async () => {
    if (await roll(page).isVisible()) {
      await roll(page).click();
      await page.getByRole('button', { name: 'Continue' }).click();
    }
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeVisible({ timeout: 200 });
  }).toPass();
  const { log } = await saved(page);
  expect(log.find(({ type }: { type: string }) => type === 'check').rolls).toEqual(Array.from({ length: dice }, () => 1));
});

test('a shot of the computer shows its rolls, also when the player has nothing to roll', async ({ page }) => {
  await setSpeed(page, 'fast');
  await keepBattle(page, 'combat', 1, [piece('0-1', T34, [30, 24], { hitPoints: 1 }), piece('0-2', T34, [4, 4]), piece('1-1', TIGER, [40, 24], { angle: 180 })]);
  await page.goto('/battles/b1');
  const dialog = page.getByRole('dialog').filter({ has: page.getByRole('list', { name: 'Steps of the roll' }) });
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeVisible();
  await expect(roll(page)).toHaveCount(0);
  await expect(dialog.getByRole('heading', { name: /^The computer shoots: / })).toBeVisible();
  const { units, log } = await saved(page);
  expect(units[0].status).toBe('destroyed');
  for (const title of ['Shots', 'Penetration', 'Damage']) await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(dialog.getByText(/destroyed/i).first()).toBeVisible();
  // It waits until its rolls have been read.
  await page.waitForTimeout(700);
  expect((await saved(page)).log).toEqual(log);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect.poll(async () => { const now = await saved(page); return now.log.length > log.length || now.phase !== 'combat' || now.active === 0; }).toBe(true);
});

test('its turn is paused, followed order by order and goes on after reloading', async ({ page }) => {
  await setSpeed(page, 'slow');
  await keepBattle(page, 'movement', 1, [piece('0-1', TIGER, [10, 24]), piece('1-1', T34, [62, 20]), piece('1-2', T34, [62, 28]), piece('1-3', RIFLES, [60, 24])]);
  await page.goto('/battles/b1');
  await expect(controls(page)).toBeVisible();
  const table = page.getByRole('group', { name: 'Empty', exact: true });
  await table.locator('..').focus();
  await page.keyboard.press('p');
  await expect(controls(page).getByRole('button', { name: 'Go on' })).toBeVisible();
  // It can be looked at, without giving it orders.
  await page.getByRole('button', { name: 'Units', exact: true }).click();
  await page.getByRole('region', { name: 'Units' }).getByRole('button', { name: /T-34/ }).first().click();
  await expect(page.getByRole('dialog', { name: /T-34/ })).toBeVisible();
  await expect(page.getByRole('dialog', { name: /T-34/ }).getByRole('button', { name: /Move/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Go to actions' })).toHaveCount(0);

  // Turning a unit or ending a phase leaves nothing in the log, but each order is saved.
  const lastSaved = async () => (await saved(page)).savedAt;
  expect(await lastSaved()).toBe('');
  await controls(page).getByRole('button', { name: 'Next order' }).click();
  await expect.poll(lastSaved).not.toBe('');
  const before = await saved(page);
  await page.waitForTimeout(400);
  expect(await saved(page)).toEqual(before);

  await page.reload();
  await controls(page).getByRole('button', { name: 'Pause' }).focus();
  await page.keyboard.press('n');
  await expect.poll(lastSaved).not.toBe(before.savedAt);
  const after = await saved(page);
  expect(after.log.slice(0, before.log.length)).toEqual(before.log);
  expect(after.dice).toBe(before.dice);
});

test('a person takes over the side of the computer, gives it back and concedes', async ({ page }) => {
  await setSpeed(page, 'slow');
  await keepBattle(page, 'movement', 1, [piece('0-1', TIGER, [10, 24]), piece('1-1', T34, [62, 20])]);
  await page.goto('/battles/b1');
  await expect(page.getByRole('heading', { name: /Side B: Computer \(Soviets\)/ })).toBeVisible();
  const takeOver = page.getByRole('button', { name: "Play the computer's side" });
  await takeOver.click();
  await expect(page.getByRole('heading', { name: /Side B: Soviets/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Go to actions' })).toBeVisible();
  await expect(controls(page)).toHaveCount(0);
  await takeOver.click();
  await expect(controls(page)).toBeVisible();

  await page.getByRole('button', { name: 'Concede' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('Side A: Germans');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Concede' }).click();
  await expect(page.getByRole('region', { name: /Side B: Computer \(Soviets\)/ })).toBeVisible();
});

test('the hard level is chosen, and sends enough units to an objective', async ({ page }) => {
  await keepBattle(page, 'movement', 1, [piece('0-1', RIFLES, [31, 24]), piece('1-1', GRENADIERS, [46, 20]), piece('1-2', GRENADIERS, [46, 28])], {
    forces: [{ name: 'Germans', cost: 500 }, { name: 'Soviets', cost: 500, computer: { level: 'hard' } }],
    playerTurn: 12, objectives: [{ id: '1', x: 36, y: 24 }], held: [0],
  });
  await setSpeed(page, 'fast');
  await page.goto('/battles');
  await expect(page.getByText(/against the computer, hard level/)).toBeVisible();
  await page.goto('/battles/b1');
  await expect.poll(async () => {
    const { units } = await saved(page);
    return units.filter(({ side, at }: { side: number; at: { x: number; y: number } }) => side === 1 && Math.hypot(at.x - 36, at.y - 24) <= 6).length;
  }, { timeout: 30_000 }).toBe(2);
});
