import { test, expect as base, type Page } from '@playwright/test';

const expect = base.configure({ timeout: 15_000 });
test.describe.configure({ timeout: 90_000 });
const nexus = (page: Page) => page.locator('mp-nexus-view-v2').first();
const plan = (page: Page) => nexus(page).locator('.stage-plan mp-spatial-viewer');
const compass = (page: Page) => nexus(page).locator('mp-nexus-compass');
type Call = { domain: string; service: string; data: Record<string, unknown> };
type Demo = { demo: { calls: Call[] } };
const sent = (page: Page) => page.evaluate(() => (window as unknown as Demo).demo.calls.filter(c => c.service));
const open = async (page: Page, more = '', gestures?: string) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(kept => { localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram' })); if (kept) localStorage.setItem('mp-nexus.gestures', kept); }, gestures);
  await page.goto('/?spatial&v2' + more); await expect(plan(page).locator('canvas')).toBeVisible(); await expect.poll(() => plan(page).evaluate(el => (el as unknown as { anchors(l: number): Map<string, unknown> }).anchors(0).size)).toBeGreaterThan(0); return errors;
};
/** The middle of a room on the page. */
const spot = (page: Page, key: string) => plan(page).evaluate((el, key) => { const v = el as unknown as { anchors(l: number): Map<string, { x: number; y: number }>; level: unknown }, at = v.anchors(0).get(key)!; return { x: at.x, y: at.y + (v.level ? 24 : 0) }; }, key);
const living = async (page: Page) => { await expect.poll(() => plan(page).evaluate(el => [...(el as unknown as { anchors(l: number): Map<string, unknown> }).anchors(0).keys()].find(k => k.endsWith('/living')) ?? '')).not.toBe(''); const key = await plan(page).evaluate(el => [...(el as unknown as { anchors(l: number): Map<string, unknown> }).anchors(0).keys()].find(k => k.endsWith('/living'))!); return spot(page, key); };
const hold = (page: Page) => nexus(page).locator('mp-nexus-hold');
const middle = async (page: Page, name: string) => { const box = (await hold(page).getByRole('button', { name, exact: true }).locator('.sign').boundingBox())!; return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; };
/** The words have finished coming out around the finger: not having left it yet is not being there. */
const still = async (page: Page, name: string) => { await expect.poll(() => hold(page).getByRole('button', { name, exact: true }).evaluate(e => e.getAnimations().filter(a => a.playState !== 'finished').length)).toBe(0); let last = { x: 0, y: 0 }; await expect.poll(async () => { const now = await middle(page, name), far = Math.hypot(now.x - last.x, now.y - last.y); last = now; return far; }, { intervals: [150] }).toBeLessThan(.5); return last; };

test('a room held down gives its settings, a word let go on sets it, and the gesture is taken back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); const errors = await open(page), at = await living(page);
  await page.mouse.move(at.x, at.y); await page.mouse.down(); await expect(hold(page).getByRole('group', { name: 'Salon' })).toBeVisible();
  const word = await still(page, 'Lumières'); await page.mouse.move(word.x, word.y); await page.mouse.up();
  // Let go at once it goes to its other state; kept a moment, the slide of the sphere takes the finger instead.
  await expect.poll(async () => (await sent(page)).length + await compass(page).count()).toBeGreaterThan(0);
  await expect(hold(page).getByRole('group')).toHaveCount(0); await expect(nexus(page).locator('mp-nexus-room')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a room held then let go keeps its words out, and one of them opens the sphere on this room', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); const errors = await open(page), at = await living(page);
  await page.mouse.move(at.x, at.y); await page.mouse.down(); await expect(hold(page).getByRole('group', { name: 'Salon' })).toBeVisible(); await page.mouse.up();
  await still(page, 'Volets'); await hold(page).getByRole('button', { name: 'Volets', exact: true }).click();
  await expect(compass(page).locator('.said')).toContainText('Salon'); expect(await sent(page)).toEqual([]);
  await page.keyboard.press('Escape'); await expect(compass(page)).toHaveCount(0);
  // Escape puts the words away without opening anything.
  await page.mouse.move(at.x, at.y); await page.mouse.down(); await expect(hold(page).getByRole('group')).toHaveCount(1); await page.mouse.up(); await page.keyboard.press('Escape'); await expect(hold(page).getByRole('group')).toHaveCount(0);
  // A finger that moves turns the house as before.
  await page.mouse.move(at.x, at.y); await Promise.all([page.mouse.down(), page.mouse.move(at.x + 60, at.y, { steps: 6 })]); await page.waitForTimeout(700); await expect(hold(page).getByRole('group')).toHaveCount(0); await page.mouse.up();
  expect(errors).toEqual([]);
});

for (const [width, height] of [[1440, 900], [390, 844]] as const) test(`the sentence opens on what it says and sets it, and the gesture is kept and taken back at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); const errors = await open(page, '&floors=uneven'), say = nexus(page).locator('.spulse .say');
  await say.getByRole('button', { name: /allumées/ }).click(); await expect(compass(page).locator('.said')).toContainText('Lumières');
  expect(await sent(page)).toEqual([]); await say.getByRole('button', { name: 'Éteindre' }).click();
  await expect.poll(() => sent(page)).toHaveLength(1); expect((await sent(page))[0]).toMatchObject({ domain: 'light', service: 'turn_off' });
  await expect(say).toContainText('tout est éteint'); await page.keyboard.press('Escape'); await expect(compass(page)).toHaveCount(0);
  await nexus(page).getByRole('button', { name: 'Derniers gestes', exact: true }).click();
  const panel = nexus(page).getByRole('region', { name: 'Derniers gestes' }); await expect(panel.locator('li')).toHaveCount(1); await expect(panel.locator('li')).toContainText('Lumières éteintes');
  await panel.getByRole('button', { name: /^Annuler/ }).click();
  await expect(panel.locator('li')).toContainText('Remis comme avant'); // The lamps are lit again, as strong as they were.
  await expect(say).toContainText('3 pièces allumées');
  await page.keyboard.press('Escape'); await expect(panel).toHaveCount(0); expect(errors).toEqual([]);
});

test('the sun stays on its way, and the forecast shows other hours without a command', async ({ page }) => {
  await page.clock.setSystemTime(new Date('2026-06-20T08:00:00Z')); await page.setViewportSize({ width: 1440, height: 900 }); const errors = await open(page);
  const sun = nexus(page).locator('.ssun'), clock = nexus(page).locator('.hclock'), bar = nexus(page).locator('mp-nexus-forecast'), at = async () => { const b = (await sun.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  await expect(sun).toBeVisible(); await page.waitForTimeout(800); const now = await clock.textContent(), from = await at();
  // Dragged outside the forecast, it does not move.
  await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(from.x + 90, from.y + 20, { steps: 5 }); await page.mouse.up();
  const after = await at(); expect(Math.hypot(after.x - from.x, after.y - from.y)).toBeLessThan(3); await expect(clock).toHaveText(now!); if (await bar.count()) await page.keyboard.press('Escape'); await expect(bar).toHaveCount(0);
  await nexus(page).locator('.spulse .out button').click(); await expect(bar).toBeVisible();
  await bar.locator('.days button').nth(1).click(); await expect(nexus(page).locator('.spulse b')).toHaveText(/21 juin/i);
  const day = await at(), hour = await clock.textContent(); await page.mouse.move(day.x, day.y); await page.mouse.down(); await page.mouse.move(day.x + 160, day.y + 40, { steps: 6 }); await page.mouse.up(); await expect(clock).not.toHaveText(hour!);
  await nexus(page).getByRole('button', { name: 'Revenir à maintenant' }).click(); await expect(bar).toHaveCount(0); await expect(clock).toHaveText(now!); expect(await sent(page)).toEqual([]); expect(errors).toEqual([]);
});

test('a weather without hours says so and shows nothing invented', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); const errors = await open(page, '&no-forecast');
  await nexus(page).locator('.spulse .out button').click(); await expect(nexus(page).getByText('Prévisions indisponibles pour le moment.')).toBeVisible(); await expect(nexus(page).locator('mp-nexus-forecast')).toHaveCount(0); expect(errors).toEqual([]);
});

test('a gesture shows itself until it has been done once', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const errors = await open(page, '', '{}'), guide = nexus(page).locator('mp-nexus-guide p.on');
  await expect(guide).toHaveText('Restez appuyé sur une pièce', { timeout: 25_000 });
  await nexus(page).locator('.sorb').click(); await expect(compass(page)).toHaveCount(1); await expect.poll(() => page.evaluate(() => localStorage.getItem('mp-nexus.gestures'))).toContain('sphere');
  expect(await sent(page)).toEqual([]); expect(errors).toEqual([]);
});
