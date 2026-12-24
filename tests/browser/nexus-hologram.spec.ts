import { test, expect, type Page } from '@playwright/test';

const nexus = (page: Page) => page.locator('mp-nexus-view-v2').first();
const viewer = (page: Page) => nexus(page).locator('.plan3d mp-spatial-viewer').first();
const choose = (page: Page) => page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram' })));

test('the plan keeps its usual look until the hologram is chosen in Personnaliser, and takes it back', async ({ page }) => {
  await page.goto('/?spatial&v2');
  await expect(viewer(page).locator('canvas')).toBeVisible();
  await expect(viewer(page)).not.toHaveAttribute('hologram');
  await expect(viewer(page).locator('.mist')).toHaveCount(0);
  const frame = () => nexus(page).locator('.main').evaluate(el => getComputedStyle(el).backgroundImage);
  expect(await frame()).not.toBe('none');

  await page.goto('/plus?spatial&v2');
  await nexus(page).getByRole('button', { name: /^Personnaliser/ }).click();
  const choice = nexus(page).getByRole('switch', { name: 'Maison en hologramme' });
  await expect(choice).toHaveAttribute('aria-checked', 'false');
  await choice.click();
  await expect(choice).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mp-nexus.appearance') ?? '{}').planStyle)).toBe('hologram');

  await page.goto('/?spatial&v2');
  await expect(viewer(page).locator('canvas')).toBeVisible();
  await expect(viewer(page)).toHaveAttribute('hologram');
  await expect(viewer(page).locator('.mist')).toHaveCount(1);
  expect(await frame()).toBe('none');

  await page.goto('/plus?spatial&v2');
  await nexus(page).getByRole('button', { name: /^Personnaliser/ }).click();
  await nexus(page).getByRole('switch', { name: 'Maison en hologramme' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mp-nexus.appearance') ?? '{}').planStyle)).toBeUndefined();
});

for (const [width, height] of [[3440, 1300], [1440, 900], [820, 1180], [390, 844]] as const) {
  test(`the glass of the hologram fades out inside the plan at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height });
    await choose(page);
    await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
    const { mask, glass, stage } = await viewer(page).locator('.mist').evaluate(el => {
      const box = (e: Element) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, height: r.height }; };
      return { mask: getComputedStyle(el).maskImage, glass: box(el), stage: box(el.parentElement!) };
    });
    // An invalid mask is dropped by the browser and would leave a rectangle on the photo.
    expect(mask).toContain('radial-gradient(closest-side');
    expect(glass.left).toBeGreaterThanOrEqual(stage.left - 1);
    expect(glass.right).toBeLessThanOrEqual(stage.right + 1);
    expect(glass.height).toBeCloseTo(stage.height, 0);
    expect(errors).toEqual([]);
  });
}

test('floors, rooms and equipment stay within reach in the hologram', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await choose(page);
  await page.goto('/?spatial&v2&floors');
  await expect(viewer(page)).toHaveAttribute('hologram');
  await expect(viewer(page).locator('[data-floor]')).toHaveCount(3);
  await viewer(page).getByRole('group', { name: 'Niveau affiché' }).getByRole('button', { name: 'Rez-de-chaussée' }).click();
  await expect(viewer(page).locator('.room-marker[data-room="living"], [data-room="living"]').first()).toBeVisible();
  await viewer(page).getByRole('button', { name: /^Lumières · Salon ·/ }).click();
  const popup = viewer(page).getByRole('dialog', { name: 'Informations de Lumières', exact: true });
  await expect(popup).toBeVisible();
  // The panel covers the screen, not only the plan: nothing around the hologram may confine it.
  const box = (await popup.boundingBox())!;
  expect(Math.abs(box.x + box.width / 2 - 720)).toBeLessThanOrEqual(1);
});
