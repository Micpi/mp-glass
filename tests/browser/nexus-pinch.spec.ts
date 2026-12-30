import { expect, test, type CDPSession, type Page } from '@playwright/test';

type Point = { x: number; y: number };
type House = HTMLElement & { scene: { controls: { getAzimuthalAngle(): number; getPolarAngle(): number; getDistance(): number }; mode?: string; pointers: Map<number, boolean>; onPlan(x: number, y: number, slop: number): boolean } };
type Nexus = HTMLElement & { room: string; chooseLayer(id: string): void };
const nexus = (page: Page) => page.locator('mp-nexus-view-v2').first();
const house = (page: Page) => nexus(page).locator('.stage-plan mp-spatial-viewer');
const open = async (page: Page) => {
  await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram' })));
  await page.goto('/?spatial&v2'); await expect(house(page).locator('.canvas canvas')).toBeVisible(); await expect(house(page)).not.toHaveAttribute('arriving'); await steady(page);
};
/** How the house is seen: turned by, tilted by, and from how far. */
const seen = (page: Page) => house(page).evaluate(el => { const c = (el as House).scene.controls; return { turn: c.getAzimuthalAngle(), tilt: c.getPolarAngle(), far: c.getDistance() }; });
const steady = async (page: Page) => { let last = ''; await expect.poll(async () => { const now = JSON.stringify(await seen(page)), same = now === last; last = now; return same; }, { intervals: [250] }).toBe(true); };
/** The names of rooms a finger can touch, in the middle of each. */
const names = (page: Page) => house(page).evaluate(el => {
  const root = el.shadowRoot!; return [...root.querySelectorAll<HTMLElement>('.room-marker>button[aria-pressed]')].flatMap(b => { const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return b.contains(root.elementFromPoint(x, y)) ? [{ x, y }] : []; });
});
/** A bare place of the house, at least 60 pixels away from `from` and from every name. */
const bare = (page: Page, from: Point) => house(page).evaluate((el, from) => {
  const root = el.shadowRoot!, canvas = root.querySelector('.canvas canvas')!, box = canvas.getBoundingClientRect(), scene = (el as House).scene;
  for (let y = box.top + 20; y < box.bottom - 20; y += 12) for (let x = box.left + 20; x < box.right - 20; x += 12) if (Math.hypot(x - from.x, y - from.y) > 60 && document.elementsFromPoint(x, y).length && root.elementFromPoint(x, y) === canvas && scene.onPlan(x, y, 0)) return { x, y };
  throw Error('the house is hidden');
}, from);
const fingers = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', ...at: (Point & { id: number })[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at });
/** One finger lands on `a`, then another on `b`; they part along the line between them, or close up when `by` is negative. */
const pinch = async (page: Page, a: Point, b: Point, by: number) => {
  const cdp = await page.context().newCDPSession(page), gap = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / gap, uy = (b.y - a.y) / gap;
  const at = (k: number) => [{ x: a.x - ux * by * k / 2, y: a.y - uy * by * k / 2, id: 1 }, { x: b.x + ux * by * k / 2, y: b.y + uy * by * k / 2, id: 2 }] as const;
  await fingers(cdp, 'touchStart', at(0)[0]); await fingers(cdp, 'touchStart', ...at(0));
  for (let i = 1; i <= 8; i++) await fingers(cdp, 'touchMove', ...at(i / 8));
  await fingers(cdp, 'touchEnd'); await cdp.detach();
};
const zooms = async (page: Page, a: Point, b: Point) => {
  const before = await seen(page); await pinch(page, a, b, 50);
  await expect.poll(async () => (await seen(page)).far).toBeLessThan(before.far * .95);
  const after = await seen(page); expect(Math.abs(after.turn - before.turn)).toBeLessThan(.01); expect(Math.abs(after.tilt - before.tilt)).toBeLessThan(.01);
  // What the fingers were on has not been touched for all that, and no finger is left behind.
  await page.waitForTimeout(500); expect(await nexus(page).evaluate(el => (el as Nexus).room)).toBe('');
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(1);
  expect(await house(page).evaluate(el => (el as House).scene.pointers.size)).toBe(0);
};

for (const [name, size] of [['phone', { width: 390, height: 844 }], ['tablet', { width: 820, height: 1180 }]] as const) test.describe(`two fingers on a ${name}`, () => {
  test.use({ hasTouch: true, isMobile: true, viewport: size });
  test('zoom the house without turning it, the second finger on the name of a room', async ({ page }) => {
    await open(page); const [word] = await names(page); await zooms(page, await bare(page, word!), word!);
  });
  test('zoom the house without turning it, the first finger on the name of a room', async ({ page }) => {
    await open(page); const [word] = await names(page); await zooms(page, word!, await bare(page, word!));
  });
  test('zoom the house from the names of two rooms', async ({ page }) => {
    await open(page); const all = await names(page), far = all.find(p => Math.hypot(p.x - all[0]!.x, p.y - all[0]!.y) > 60)!; await zooms(page, all[0]!, far);
  });
  test('zoom the house from the cover of what plays, which stays where it is', async ({ page }) => {
    await open(page); await nexus(page).evaluate(el => (el as Nexus).chooseLayer('media'));
    const cover = nexus(page).locator('mp-nexus-carry .disc').first(); await expect(cover).toBeVisible(); await expect(cover).toHaveAttribute('style', /translate/); await steady(page);
    const box = (await cover.boundingBox())!, disc = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await zooms(page, await bare(page, disc), disc); await expect(nexus(page).locator('mp-nexus-carry .disc.held')).toHaveCount(0); await expect(house(page)).not.toHaveAttribute('carrying');
  });
  test('one finger still opens a room by its name after a pinch', async ({ page }) => {
    await open(page); const [word] = await names(page); await zooms(page, await bare(page, word!), word!); await steady(page);
    const [again] = await names(page); await page.touchscreen.tap(again!.x, again!.y); await expect.poll(() => nexus(page).evaluate(el => (el as Nexus).room)).not.toBe('');
  });
});
