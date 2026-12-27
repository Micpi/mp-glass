import { expect, test, type Page } from '@playwright/test';
import { back, onScreen, openRoom } from './plan-page';

type Room = { id: string; name: string; polygon: [number, number][]; arcs?: number[]; openings?: { side: number }[] };
type Editor = HTMLElement & { draft: { floors: { rooms: Room[] }[] } };
const rooms = (page: Page) => page.locator('mp-spatial-editor').evaluate(el => (el as Editor).draft.floors[0]!.rooms);
const title = (page: Page) => page.locator('mp-spatial-editor .panel h2');
const tools = (page: Page) => page.getByRole('toolbar', { name: 'Outils du plan' });
const ready = async (page: Page) => { await expect.poll(() => page.locator('.workspace mp-spatial-viewer').evaluate(el => !!(el as unknown as { scene?: unknown }).scene)).toBe(true); await page.waitForTimeout(700); };
async function open(page: Page, width = 1440, height = 900) { await page.setViewportSize({ width, height }); await page.goto('/?spatial&studio&furnished'); await expect(title(page)).toHaveText('Rez-de-chaussée'); await ready(page); }

test('a room, a wall and a piece of furniture touched on the plan open their settings', async ({ page }) => {
  await open(page);
  const click = async (at: [number, number], y?: number) => { const p = await onScreen(page, at, y); await page.mouse.click(p.x, p.y); };
  await click([6, 3.7]); await expect(title(page)).toHaveText('Séjour');
  await click([1.2, 3.3]); await expect(title(page)).toHaveText('Salon');
  const sofa = (await page.locator('mp-spatial-editor').evaluate(el => (el as unknown as { draft: { floors: { rooms: { furniture: { kind: string; at: [number, number] }[] }[] }[] } }).draft.floors[0]!.rooms[0]!.furniture)).find(i => i.kind === 'sofa')!;
  await click(sofa.at, .4); await expect(title(page)).toHaveText('Canapé');
  // Its size is set there, and one step back leads to the room, then to the level.
  await page.getByRole('group', { name: 'Canapé' }).getByRole('spinbutton', { name: 'Orientation (°)' }).fill('90'); await page.keyboard.press('Tab');
  await back(page); await expect(title(page)).toHaveText('Salon');
  await click([5, 3.2]); await expect(title(page)).toHaveText(/^Mur 2/);
  await page.screenshot({ path: test.info().outputPath('wall.png') });
  // Longer, the wall takes the rooms along.
  await page.getByRole('spinbutton', { name: 'Longueur du mur (m)' }).fill('4.5'); await page.keyboard.press('Tab');
  await expect.poll(async () => (await rooms(page))[0]!.polygon).toEqual([[0, 0], [5, 0], [5, 4.5], [0, 4.5]]);
  await page.getByRole('button', { name: 'Porte', exact: true }).click(); await expect(title(page)).toHaveText('Porte'); expect((await rooms(page))[0]!.openings!.at(-1)!.side).toBe(1);
  await page.keyboard.press('Escape'); await expect(title(page)).toHaveText('Salon'); await page.keyboard.press('Escape'); await expect(title(page)).toHaveText('Rez-de-chaussée');
});

test('a corner pulled reshapes the room and its neighbours, and is undone', async ({ page }) => {
  await open(page); await openRoom(page, 'Salon'); await page.waitForTimeout(700);
  const before = await rooms(page), corner = page.getByRole('button', { name: 'Coin 3 de Salon' }), box = (await corner.boundingBox())!, from = await onScreen(page, [5, 4], 0), to = await onScreen(page, [5.6, 4.5], 0), x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + (to.x - from.x), y + (to.y - from.y), { steps: 6 }); await page.screenshot({ path: test.info().outputPath('corner.png') }); await page.mouse.up();
  await expect.poll(async () => (await rooms(page))[0]!.polygon[2]![0]).toBeCloseTo(5.6, 1);
  const after = await rooms(page); expect(after[0]!.polygon[2]![1]).toBeCloseTo(4.5, 1); expect(after[1]!.polygon[0]![0]).toBeCloseTo(5.6, 1);
  await page.locator('.workspace mp-spatial-viewer').getByRole('toolbar').getByRole('button', { name: 'Annuler' }).click();
  await expect.poll(async () => (await rooms(page)).map(r => r.polygon)).toEqual(before.map(r => r.polygon));
  // By the keyboard too.
  await corner.focus(); await page.keyboard.press('ArrowRight'); await expect.poll(async () => (await rooms(page))[0]!.polygon[2]![0]).toBeGreaterThan(5);
});

test('the tape measures between two points and « Déplacer » off protects the plan', async ({ page }) => {
  await open(page); await openRoom(page, 'Salon');
  await tools(page).getByRole('button', { name: 'Vue de dessus' }).click(); await page.waitForTimeout(900);
  await tools(page).getByRole('button', { name: 'Mesurer' }).click();
  for (const at of [[0, 0], [5, 0]] as [number, number][]) { const p = await onScreen(page, [at[0] ? 4.95 : .05, .05], 0); await page.mouse.click(p.x, p.y); }
  await expect(page.locator('.reading-tape')).toHaveText(/^5([,.]0+)? m$/); await page.screenshot({ path: test.info().outputPath('tape.png') });
  await page.keyboard.press('Escape'); await expect(page.locator('.reading-tape')).toBeHidden();
  await tools(page).getByRole('button', { name: 'Déplacer' }).click(); await expect(page.getByRole('button', { name: /^Coin / })).toHaveCount(0);
});

for (const [width, height] of [[390, 844], [320, 640], [844, 390], [820, 1180]] as const) test.describe(`on a touch screen ${width}×${height}`, () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width, height } });
  test('the plan stays in view and its settings are reached with taps', async ({ page }) => {
    await open(page, width, height);
    const line = page.getByRole('group', { name: 'Pièces du niveau' }).getByRole('button', { name: /^Salon/ }); await line.scrollIntoViewIfNeeded(); await line.tap(); await expect(title(page)).toHaveText('Salon');
    const door = page.getByRole('group', { name: 'Ajouter à la pièce' }).getByRole('button', { name: 'Porte', exact: true }); await door.scrollIntoViewIfNeeded(); await door.tap();
    const canvas = page.locator('.workspace mp-spatial-viewer canvas'); await expect(canvas).toBeInViewport();
    const asked = page.locator('.workspace .picking'), words = asked.locator('span'); await expect(asked).toBeVisible(); expect(await words.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    const house = (await page.locator('.workspace .house').boundingBox())!, note = (await asked.boundingBox())!; expect(note.x).toBeGreaterThanOrEqual(house.x); expect(note.x + note.width).toBeLessThanOrEqual(house.x + house.width + 1); expect(note.y + note.height).toBeLessThanOrEqual(house.y + house.height);
    await asked.getByRole('button', { name: 'Annuler' }).tap(); await expect(asked.filter({ hasText: 'Touchez' })).toHaveCount(0);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); expect(wide).toBeLessThanOrEqual(0);
    await page.screenshot({ path: test.info().outputPath('touch.png') });
    const step = page.locator('mp-spatial-editor .panel button.back'); await step.scrollIntoViewIfNeeded(); await step.tap(); await expect(title(page)).toHaveText('Salon');
  });
});
