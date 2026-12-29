import { test, expect, type Page } from '@playwright/test';

type Drawn = HTMLElement & { scene?: { born?: { age: number } } };
/** Counts how often the house draws itself, on a screen free to do so; a reload keeps what the page wrote. */
const fresh = (page: Page, look: object = {}) => page.addInitScript(look => {
  if (!sessionStorage.getItem('fresh')) { sessionStorage.setItem('fresh', '1'); localStorage.removeItem('mp-nexus.house-drawn'); localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram', ...look })); }
  const w = window as unknown as { births: number }; w.births = 0;
  addEventListener('plan-birth', () => { w.births++; }, true);
}, look);
/** Keeps the drawing at its beginning until `release`: on a busy computer it may be over before the test looks at it. */
const held = (page: Page) => page.addInitScript(() => addEventListener('plan-birth', e => { (e.composedPath()[0] as unknown as { scene: { born: { step(): void } } }).scene.born.step = () => undefined; }, true));
const release = (page: Page) => stage(page).evaluate(el => { delete (el as unknown as { scene: { born?: { step?: unknown } } }).scene.born?.step; });
const births = (page: Page) => page.evaluate(() => (window as unknown as { births: number }).births);
const stage = (page: Page) => page.locator('mp-nexus-view-v2 .stage-plan mp-spatial-viewer');
const drawing = (page: Page) => stage(page).evaluate(el => !!(el as Drawn).scene?.born);
const settled = async (page: Page) => { await expect(stage(page).locator('canvas')).toBeVisible({ timeout: 40_000 }); await expect.poll(() => drawing(page), { timeout: 40_000 }).toBe(false); };

for (const [name, size] of [['computer', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]] as const) {
  test(`the house draws itself each time Nexus is opened on a ${name}`, async ({ page }) => {
    test.slow(); // The house draws itself three times.
    await page.setViewportSize(size); await fresh(page);
    await page.goto('/?spatial&v2');
    await expect.poll(() => births(page), { timeout: 20_000 }).toBe(1);
    await settled(page);
    await expect(stage(page)).not.toHaveAttribute('arriving');
    await expect(stage(page).locator('.room-marker').first()).toBeVisible();
    await page.reload();
    await expect.poll(() => births(page), { timeout: 20_000 }).toBe(1);
    await settled(page);
    // A glance at another application leaves the house as it is; coming back after a while opens it again.
    const away = (seconds: number) => page.evaluate(seconds => {
      const turn = (state: string) => { Object.defineProperty(document, 'visibilityState', { configurable: true, value: state }); document.dispatchEvent(new Event('visibilitychange')); };
      turn('hidden'); const now = Date.now.bind(Date); Date.now = () => now() + seconds * 1000; turn('visible');
    }, seconds);
    await away(5); await page.waitForTimeout(600);
    expect(await births(page)).toBe(1);
    await away(60);
    await expect.poll(() => births(page)).toBe(2);
    await settled(page);
  });
}

test('a touch while the house draws itself hurries it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await fresh(page); await held(page);
  await page.goto('/?spatial&v2');
  await expect.poll(() => births(page), { timeout: 20_000 }).toBe(1);
  // Held at its beginning, then touched: it still ends, and the house answers.
  await page.mouse.click(720, 430);
  expect(await stage(page).evaluate(el => (el as unknown as { scene: { born?: { rush: boolean } } }).scene.born?.rush)).toBe(true);
  await release(page);
  await settled(page);
});

test('one floor comes out of the same points as a whole house, goes through them to rest, and keeps none', async ({ page }) => {
  test.slow();
  type Sky = HTMLElement & { scene: { born?: { age: number }; gathered?: object; formed: number; restful: number; setDream(speed?: number): void } };
  const sky = () => stage(page).evaluate(el => { const { gathered, formed, restful } = (el as Sky).scene; return { stars: !!gathered, formed, restful }; });
  await page.setViewportSize({ width: 1024, height: 768 }); await fresh(page); await held(page);
  await page.goto('/?spatial&v2');
  await expect.poll(() => births(page), { timeout: 20_000 }).toBe(1);
  expect((await sky()).stars).toBe(true);
  await release(page);
  await settled(page); expect(await sky()).toEqual({ stars: false, formed: 1, restful: 0 });
  // Followed picture after picture: the passage may come and go between two looks of the test.
  await stage(page).evaluate(el => { const { scene } = el as Sky, w = window as unknown as { least: number }; w.least = 1; const look = () => { w.least = Math.min(w.least, scene.formed); requestAnimationFrame(look); }; look(); scene.setDream(2); });
  await expect.poll(() => page.evaluate(() => (window as unknown as { least: number }).least), { timeout: 30_000 }).toBeLessThan(.95);
  await expect.poll(sky, { timeout: 30_000 }).toEqual({ stars: false, formed: 1, restful: 0 });
});

for (const [name, look, reduced] of [['effects off', { motion: false }, false], ['the setting off', { houseDrawing: false }, false], ['reduced motion', {}, true]] as const) {
  test(`with ${name} the house is there at once`, async ({ page }) => {
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
    await fresh(page, look);
    await page.goto('/?spatial&v2');
    await expect(stage(page).locator('.room-marker').first()).toBeVisible({ timeout: 20_000 });
    expect(await drawing(page)).toBe(false);
    await expect(stage(page)).not.toHaveAttribute('arriving');
  });
}

test('the setting turns the drawing off for this screen, and on again for the next visit home', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram' })));
  await page.goto('/plus?spatial&v2');
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.getByRole('button', { name: /^Personnaliser/ }).click();
  const row = nexus.getByRole('switch', { name: 'La maison se dessine à l’ouverture' });
  await expect(row).toHaveAttribute('aria-checked', 'true');
  await row.click(); await expect(row).toHaveAttribute('aria-checked', 'false');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mp-nexus.appearance')!).houseDrawing)).toBe(false);
  await row.click(); await expect(row).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => localStorage.getItem('mp-nexus.house-drawn'))).toBeNull();
});

test('another way for the house to appear is kept for this screen, and used by the plan', async ({ page }) => {
  await fresh(page, { houseArrival: 'rise' });
  await page.goto('/plus?spatial&v2');
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.getByRole('button', { name: /^Personnaliser/ }).click();
  const ways = nexus.getByRole('group', { name: 'Apparition de la maison' }), kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('mp-nexus.appearance')!).houseArrival);
  await expect(ways.getByRole('button', { name: 'Levée' })).toHaveAttribute('aria-pressed', 'true');
  await ways.getByRole('button', { name: 'Étoiles' }).click();
  expect(await kept()).toBeUndefined();
  await ways.getByRole('button', { name: 'Balayage' }).click();
  await expect(ways.getByRole('button', { name: 'Balayage' })).toHaveAttribute('aria-pressed', 'true');
  expect(await kept()).toBe('sweep');
  await page.goto('/?spatial&v2');
  await expect.poll(() => births(page), { timeout: 20_000 }).toBe(1);
  expect(await stage(page).evaluate(el => (el as unknown as { scene: { arrival: string } }).scene.arrival)).toBe('sweep');
  await settled(page);
});
