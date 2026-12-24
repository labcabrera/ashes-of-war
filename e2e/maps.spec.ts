/**
 * Maps: creating and editing them, keeping them and sharing them as files.
 */
import { readFileSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import { expect, storedArmies, test } from './fixtures';

const MAPS_KEY = 'aow:maps';
const storedMaps = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.maps ?? [], MAPS_KEY);
const elementsOf = async (page: Page) => (await storedMaps(page))[0].elements;

const river = JSON.parse(readFileSync('src/data/maps/river-crossing.json', 'utf8'));
const ownMap = { ...river, id: 'own', name: 'My river', savedAt: '' };
const emptyMap = { ...ownMap, elements: [], name: 'Empty' };

const keep = (page: Page, value: unknown) =>
  page.addInitScript(([key, text]) => {
    if (!localStorage.getItem(key!)) localStorage.setItem(key!, text!);
  }, [MAPS_KEY, JSON.stringify(value)]);
const keepMaps = (page: Page, ...maps: unknown[]) => keep(page, { _version: 1, maps });

const table = (page: Page, name = 'Empty') => page.getByRole('group', { name, exact: true });

/** A place of the table on the screen, in inches. */
const spot = (page: Page, at: [number, number], name?: string) => table(page, name).evaluate((svg, [x, y]) => {
  const point = new DOMPoint(x, y).matrixTransform((svg as SVGSVGElement).getScreenCTM()!);
  return [point.x, point.y] as [number, number];
}, at);

/** Drags with the mouse between two points of the table, in inches. */
async function drag(page: Page, from: [number, number], to: [number, number], name?: string) {
  await table(page, name).scrollIntoViewIfNeeded();
  await page.mouse.move(...(await spot(page, from, name)));
  await page.mouse.down();
  await page.mouse.move(...(await spot(page, to, name)), { steps: 5 });
  await page.mouse.up();
}

const write = async (field: Locator, value: number) => {
  await field.fill(String(value));
  await field.press('Enter');
};

test.describe('editor', () => {
  test.skip(({ isMobile }) => isMobile, 'needs a large screen');

  test('a new map keeps a wood that is moved and turned', async ({ page }) => {
    await page.goto('/maps');
    await page.getByRole('button', { name: 'New map' }).click();
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'New map' })).toBeVisible();
    expect(await storedMaps(page)).toMatchObject([{ width: 72, height: 48, elements: [] }]);

    await page.getByRole('button', { name: 'Woods' }).click();
    await drag(page, [36, 24], [20.2, 18.1], 'New map');
    await write(page.getByLabel('Angle (°)'), 45);
    await expect.poll(() => elementsOf(page)).toMatchObject([{ kind: 'woods', x: 20, y: 18, angle: 45 }]);

    await page.reload();
    await expect(page.getByRole('img', { name: 'Woods 1' })).toBeVisible();
    await page.getByRole('button', { name: 'Woods 1' }).click();
    await expect(page.getByLabel('X', { exact: true })).toHaveValue('20');
    await expect(page.getByLabel('Angle (°)')).toHaveValue('45');
  });

  test('a drag is undone at once, and what was being written is not lost', async ({ page }) => {
    await keepMaps(page, emptyMap);
    await page.goto('/maps/own');
    await page.getByRole('button', { name: 'Building' }).click();
    await page.getByLabel('Angle (°)').fill('90');
    await drag(page, [36, 24], [50, 30]);
    await expect.poll(() => elementsOf(page)).toMatchObject([{ x: 50, y: 30, angle: 90 }]);
    await page.keyboard.press('Control+z');
    await expect.poll(() => elementsOf(page)).toMatchObject([{ x: 36, y: 24, angle: 90 }]);
    await page.keyboard.press('Control+Shift+z');
    await expect.poll(() => elementsOf(page)).toMatchObject([{ x: 50, y: 30 }]);
  });

  test('what was changed can still be undone after the window was narrow', async ({ page }) => {
    await keepMaps(page, emptyMap);
    await page.goto('/maps/own');
    await page.getByRole('button', { name: 'Hill' }).click();
    await page.setViewportSize({ width: 800, height: 900 });
    await expect(page.getByText('To edit the map, open it on a larger screen.')).toBeVisible();
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(() => elementsOf(page)).toEqual([]);
  });

  test.describe('with a finger', () => {
    test.use({ hasTouch: true, viewport: { width: 1024, height: 700 } });

    test('only what is chosen moves', async ({ page, context }) => {
      await keepMaps(page, { ...emptyMap, elements: [{ id: 'a', kind: 'building', x: 20, y: 24, width: 6, height: 6, angle: 0 }] });
      await page.goto('/maps/own');
      await table(page).waitFor();
      const session = await context.newCDPSession(page);
      const swipe = async (from: [number, number], to: [number, number]) => {
        const [start, end] = [await spot(page, from), await spot(page, to)];
        const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', share?: number) =>
          session.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: share === undefined ? [] : [{
              x: start[0] + (end[0] - start[0]) * share,
              y: start[1] + (end[1] - start[1]) * share,
            }],
          });
        await send('touchStart', 0);
        for (const share of [0.25, 0.5, 0.75, 1]) await send('touchMove', share);
        await send('touchEnd');
      };
      await swipe([20, 24], [20, 14]);
      await expect(page.getByRole('button', { name: 'Building 1' })).toHaveAttribute('aria-pressed', 'true');
      expect(await elementsOf(page)).toMatchObject([{ x: 20, y: 24 }]);
      await page.waitForTimeout(300);
      await swipe([20, 24], [40, 16]);
      await expect.poll(() => elementsOf(page)).toMatchObject([{ x: 40, y: 16 }]);
    });
  });

  test('handles resize and turn an element', async ({ page }) => {
    await keepMaps(page, { ...emptyMap, elements: [{ id: 'a', kind: 'building', x: 36, y: 24, width: 6, height: 4, angle: 0 }] });
    await page.goto('/maps/own');
    await page.getByRole('button', { name: 'Building 1' }).click();
    await drag(page, [39, 26], [41, 28]);
    await expect.poll(() => elementsOf(page)).toMatchObject([{ x: 36, y: 24, width: 10, height: 8 }]);
    const turn = async (part: string, to: [number, number]) => {
      const knob = page.locator(`[data-part="${part}"]`);
      const [x, y] = await Promise.all(['cx', 'cy'].map(async (name) => Number(await knob.getAttribute(name))));
      await drag(page, [x!, y!], to);
    };
    await turn('rotate:up', [46, 24]);
    await expect.poll(() => elementsOf(page)).toMatchObject([{ angle: 90 }]);
    // At the edge of the table, the handle is on the other side.
    await write(page.getByLabel('X', { exact: true }), 71);
    await turn('rotate:down', [71, 40]);
    await expect.poll(() => elementsOf(page)).toMatchObject([{ x: 71, angle: 0 }]);
  });

  test('a road bends at a new point and keeps its ends', async ({ page }) => {
    await keepMaps(page, emptyMap);
    await page.goto('/maps/own');
    await page.getByRole('button', { name: 'Road' }).click();
    await drag(page, [36, 24], [36, 34]);
    await expect.poll(() => elementsOf(page)).toMatchObject([{ points: [{ x: 24, y: 24 }, { x: 36, y: 34 }, { x: 48, y: 24 }] }]);
    await drag(page, [48, 24], [60, 20]);
    await expect.poll(async () => (await elementsOf(page))[0].points[2]).toEqual({ x: 60, y: 20 });
    await page.getByRole('button', { name: 'Delete point 2' }).click();
    await expect.poll(async () => (await elementsOf(page))[0].points).toHaveLength(2);
  });

  test('deployment zones are moved and resized, and warn when they overlap', async ({ page }) => {
    await keepMaps(page, emptyMap);
    await page.goto('/maps/own');
    const warning = page.getByText('The deployment zones overlap.');
    await expect(warning).toBeHidden();
    await page.getByRole('button', { name: 'Deployment zone B' }).click();
    await drag(page, [30, 42], [30, 14]);
    await expect(warning).toBeVisible();
    await expect.poll(async () => (await storedMaps(page))[0].zones[1]).toEqual({ x: 0, y: 8, width: 72, height: 12 });
    await page.getByRole('button', { name: 'Deployment zone A' }).click();
    await drag(page, [72, 12], [40, 7]);
    await expect(warning).toBeHidden();
    await expect.poll(async () => (await storedMaps(page))[0].zones[0]).toEqual({ x: 0, y: 0, width: 40, height: 7 });
  });

  test('the table is zoomed and moved, and what is dragged follows the finer steps', async ({ page }) => {
    await keepMaps(page, { ...emptyMap, elements: [{ id: 'a', kind: 'wall', x: 36, y: 24, width: 6, height: 1, angle: 0 }] });
    await page.goto('/maps/own');
    await table(page).scrollIntoViewIfNeeded();
    const before = await spot(page, [36, 24]);
    await page.mouse.move(...before);
    for (let turn = 0; turn < 3; turn += 1) await page.mouse.wheel(0, -200);
    await expect(page.getByRole('button', { name: 'Zoom out' })).toBeEnabled();
    const after = await spot(page, [36, 24]);
    expect(Math.hypot(after[0] - before[0], after[1] - before[1])).toBeLessThan(1);
    await drag(page, [30, 20], [33, 22]);
    expect((await spot(page, [36, 24]))[0]).toBeGreaterThan(after[0] + 20);
    expect(await elementsOf(page)).toMatchObject([{ x: 36, y: 24 }]);

    await page.getByRole('combobox', { name: 'Step' }).click();
    await page.getByRole('option', { name: '0.25"' }).click();
    // Until it has faded, the menu is still over the table.
    await expect(page.locator('.MuiPopover-root')).toHaveCount(0);
    await drag(page, [36, 24], [37.3, 25.1]);
    await expect.poll(() => elementsOf(page)).toMatchObject([{ x: 37.25, y: 25 }]);
    await page.keyboard.down('Shift');
    await drag(page, [37.25, 25], [38.35, 25]);
    await page.keyboard.up('Shift');
    await expect.poll(async () => (await elementsOf(page))[0].x).toBeCloseTo(38.35, 1);
  });

  test('a small map is built without a pointer', async ({ page }) => {
    await keepMaps(page, emptyMap);
    await page.goto('/maps/own');
    const press = async (target: Locator, key = 'Enter') => {
      await target.focus();
      await page.keyboard.press(key);
    };
    await press(page.getByRole('button', { name: 'River' }));
    await press(page.getByRole('button', { name: 'Bridge' }));
    await expect(page.getByText('Bridge 1: 38, 26')).toBeAttached();
    for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowUp', 'r']) await page.keyboard.press(key);
    await expect(page.getByText('Bridge 1: 36, 24')).toBeAttached();
    await expect.poll(() => elementsOf(page)).toMatchObject([{ kind: 'river' }, { kind: 'bridge', x: 36, y: 24, angle: 15 }]);

    await press(page.getByRole('button', { name: 'River 1' }));
    await press(page.getByRole('button', { name: 'Bring to front' }));
    await expect.poll(async () => (await elementsOf(page))[1].kind).toBe('river');
    await page.keyboard.press('Control+d');
    await expect.poll(() => elementsOf(page)).toHaveLength(3);
    await page.keyboard.press('Delete');
    await expect.poll(() => elementsOf(page)).toHaveLength(2);
    await press(page.getByRole('button', { name: 'Deployment zone A' }));
    await page.keyboard.press('ArrowDown');
    await expect.poll(async () => (await storedMaps(page))[0].zones[0].y).toBe(1);
  });

  test('a copy of a ready-made map leaves the original as it was', async ({ page }) => {
    await page.goto('/maps/river-crossing');
    await expect(page.getByRole('button', { name: 'Undo' })).toBeHidden();
    await page.getByRole('button', { name: 'Copy to edit' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'River crossing (copy)' })).toBeVisible();
    const [copy] = await storedMaps(page);
    expect(copy).toMatchObject({ width: 72, height: 48, elements: river.elements, zones: river.zones });
  });
});

test('a map is shown whole on a phone, without editing tools', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'only on a phone');
  await keepMaps(page, ownMap);
  await page.goto('/maps/own');
  await expect(page.getByText('To edit the map, open it on a larger screen.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeHidden();
  const drawing = table(page, 'My river');
  const width = page.viewportSize()!.width;
  const whole = (await drawing.boundingBox())!;
  expect(whole.x).toBeGreaterThanOrEqual(0);
  expect(whole.x + whole.width).toBeLessThanOrEqual(width);
  await page.getByRole('button', { name: 'Zoom in' }).click();
  expect((await drawing.boundingBox())!.width).toBeGreaterThan(whole.width * 1.4);

  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'My river (copy)' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Maps' })).toBeVisible();
  expect(await storedMaps(page)).toMatchObject([{ id: 'own' }]);
});

test('a map makes the round trip through a file', async ({ page }) => {
  await keepMaps(page, { ...ownMap, elements: [{ ...river.elements[0], effects: { movement: 'rough' } }] });
  await page.goto('/maps');
  const download = page.waitForEvent('download');
  await page.getByRole('article', { name: 'My river' }).getByRole('button', { name: 'Export' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('My_river.aow-map.json');
  await page.getByLabel('Import').setInputFiles(await file.path());
  await expect(page.getByText('Map imported.')).toBeVisible();
  const [original, copy] = await storedMaps(page);
  expect({ ...copy, id: original.id, savedAt: '' }).toEqual(original);
  expect(copy.id).not.toBe(original.id);
});

test('the file of a list is not taken for a map', async ({ page }) => {
  await page.goto('/maps');
  await page.getByLabel('Import').setInputFiles({
    name: 'force.aow.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ _version: 5, id: 'a', name: 'Force', nodes: [] })),
  });
  await expect(page.getByText('The file has no maps that can be read.')).toBeVisible();
  expect(await storedMaps(page)).toEqual([]);
  expect(await storedArmies(page)).toBeNull();
});

test('maps of a newer version are kept until they are discarded', async ({ page }) => {
  const newer = { _version: 99, maps: [{ secret: true }] };
  await keep(page, newer);
  await page.goto('/maps');
  await expect(page.getByText('The saved maps are from another version', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy' })).toHaveCount(0);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  expect(JSON.parse(readFileSync(await (await download).path(), 'utf8'))).toEqual(newer);
  await page.getByRole('button', { name: 'Discard' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Discard' }).click();
  await expect(page.getByRole('button', { name: 'Copy' }).first()).toBeVisible();
  expect(await storedMaps(page)).toEqual([]);
});

test('a map that cannot be saved stays on the screen', async ({ page }) => {
  await page.goto('/maps');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('full');
    };
  });
  await page.getByRole('article', { name: 'Open fields' }).getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByText('The last change could not be saved', { exact: false })).toBeVisible();
  await expect(page.getByRole('article', { name: 'Open fields (copy)' })).toBeVisible();
});

for (const language of ['en', 'es'] as const) {
  test.describe(language, () => {
    test.use({ language });
    for (const width of [900, 1000]) {
      test(`the header fits in ${width} pixels`, async ({ page, isMobile }) => {
        test.skip(isMobile, 'only large screens');
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/maps');
        await page.getByRole('main').getByRole('heading', { level: 1 }).waitFor();
        const header = page.getByRole('banner');
        await expect(header.getByRole('link', { name: /Maps|Mapas/ })).toBeVisible({ visible: width >= 1000 });
        await expect(header.getByRole('button', { name: /Open navigation|Abrir navegación/ })).toBeVisible({ visible: width < 1000 });
        const problems = await header.evaluate((element) => {
          const items = Array.from(element.querySelectorAll('a, button'), (item) => item.getBoundingClientRect()).filter((box) => box.width > 0);
          return items.filter(({ right, left, height }, index) => right > innerWidth || height > 50 || (items[index - 1]?.right ?? 0) > left + 1).length;
        });
        expect(problems).toBe(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      });
    }
  });
}
