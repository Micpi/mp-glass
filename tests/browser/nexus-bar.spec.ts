import { test, expect as base, type Page } from '@playwright/test';

const expect = base.configure({ timeout: 15_000 });
test.describe.configure({ timeout: 90_000 });
const nexus = (page: Page) => page.locator('mp-nexus-view-v2').first();
const compass = (page: Page) => nexus(page).locator('mp-nexus-compass');
const word = (page: Page, name: string) => nexus(page).locator('.smode', { hasText: name });
type Demo = { demo: { calls: { domain: string; service: string }[] } };
const sent = (page: Page) => page.evaluate(() => (window as unknown as Demo).demo.calls.filter(c => c.service));

for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [844, 390], [820, 1180], [1024, 768], [3440, 1440]] as const) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width < 1300 });
    test('a word of the bar shows it on the house and sets it, and stays in sight', async ({ page }, info) => {
      const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram' })));
      await page.goto('/?spatial&v2&floors=uneven'); await expect(nexus(page).locator('.stage-plan canvas')).toBeVisible();
      const press = async (name: string) => { const at = word(page, name); await expect(at).toBeVisible(); if (width < 1300) await at.tap(); else await at.click(); };
      await press('Lumières'); await expect(compass(page).locator('.said')).toContainText('Lumières'); await expect(word(page, 'Lumières')).toHaveAttribute('aria-expanded', 'true');
      await page.waitForTimeout(900); await page.screenshot({ path: info.outputPath('lights.jpg'), type: 'jpeg', quality: 80 });
      // From one word to another, without closing anything.
      await press('Volets'); await expect(compass(page).locator('.said')).toContainText('Volets'); await expect(word(page, 'Volets')).toHaveAttribute('aria-pressed', 'true');
      await expect(word(page, 'Lumières')).toHaveAttribute('aria-expanded', 'false'); await page.waitForTimeout(900); await page.screenshot({ path: info.outputPath('covers.jpg'), type: 'jpeg', quality: 80 });
      expect(await sent(page)).toEqual([]);
      // The words stand clear of the settings above them.
      const [bar, tools] = [await word(page, 'Volets').boundingBox(), await compass(page).locator('.tools').boundingBox()]; expect(tools!.y + tools!.height).toBeLessThanOrEqual(bar!.y + 14);
      // No word is written over another.
      const seen = await nexus(page).locator('.smode').evaluateAll(all => all.filter(el => Number(getComputedStyle(el).opacity) > .2).map(el => el.querySelector('span')!.getBoundingClientRect()).map(r => [r.left, r.right] as const).sort((a, b) => a[0] - b[0]));
      for (let i = 1; i < seen.length; i++) expect(seen[i]![0]).toBeGreaterThanOrEqual(seen[i - 1]![1]);
      // The same word again leaves, and the house keeps showing it.
      await press('Volets'); await expect(compass(page)).toHaveCount(0); await expect(word(page, 'Volets')).toHaveAttribute('aria-pressed', 'true');
      // So does the arrow; the sphere itself keeps all its words.
      await press('Climat'); await expect(compass(page).locator('.said')).toContainText('Climat'); await compass(page).getByRole('button', { name: 'Retour', exact: true }).click(); await expect(compass(page)).toHaveCount(0);
      await page.waitForTimeout(500); await nexus(page).locator('.sorb').click(); await expect(compass(page).getByRole('button', { name: /^Lumières/ })).toBeVisible(); await expect(nexus(page).locator('main.shome')).not.toHaveAttribute('data-bar');
      expect(errors).toEqual([]);
    });
  });
}

test('an order from a word of the bar reaches the lamps of the house', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram' })));
  await page.goto('/?spatial&v2&floors=uneven'); await expect(nexus(page).locator('.stage-plan canvas')).toBeVisible();
  await word(page, 'Lumières').click(); await compass(page).getByRole('button', { name: /^Éteindre/ }).first().click();
  await expect.poll(() => sent(page)).toHaveLength(1); expect((await sent(page))[0]).toMatchObject({ domain: 'light', service: 'turn_off' });
});
