import { expect, test, type Page } from '@playwright/test';

const viewer = (page: Page) => page.locator('mp-nexus-view-v2').first().locator('.stage-plan mp-spatial-viewer');
const stops = (page: Page) => viewer(page).locator('.lift .stop');
const shown = (page: Page) => viewer(page).locator('.lift .stop[aria-pressed=true] b');
const middle = async (page: Page, i: number) => { const b = (await stops(page).nth(i).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const open = async (page: Page, query = '') => {
  await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram' })));
  await page.goto(`/?spatial&v2&floors${query}`);
  // The controls come once the house has drawn itself.
  await expect(viewer(page).locator('.canvas canvas')).toBeVisible({ timeout: 20_000 });
  await expect(viewer(page)).not.toHaveAttribute('arriving', { timeout: 15_000 });
  await expect(stops(page)).toHaveCount(4);
};

for (const [width, height] of [[320, 568], [390, 844], [844, 390], [820, 1180]] as const) test.describe(`by touch, ${width} × ${height}`, () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width, height } });
  test('the lift answers a tap and a finger sliding along it', async ({ page }) => {
    await open(page);
    await expect(shown(page)).toHaveText('Toute la maison');
    // Every stop on the page, reached by the finger itself: nothing lies over it.
    for (const [i, name] of [[2, 'Rez-de-chaussée'], [3, 'Sous-sol'], [0, 'Toute la maison'], [1, 'Étage']] as const) {
      const at = await middle(page, i); expect(at.y).toBeLessThan(height); expect(at.x).toBeGreaterThan(0);
      await page.touchscreen.tap(at.x, at.y); await expect(shown(page)).toHaveText(name);
    }
    await expect(viewer(page).locator('[data-room="room-1"]')).toBeAttached();
    const from = await middle(page, 1), to = await middle(page, 3), touch = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = 0) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: from.x, y }] });
    await send('touchStart', from.y);
    for (let i = 1; i <= 4; i++) await send('touchMove', from.y + (to.y - from.y) * i / 8);
    // The house follows before the finger lets go, and the names stand beside it.
    await expect(shown(page)).toHaveText('Rez-de-chaussée'); await expect(stops(page).nth(3).locator('.tell')).toHaveCSS('opacity', '1');
    for (let i = 5; i <= 8; i++) await send('touchMove', from.y + (to.y - from.y) * i / 8);
    await send('touchEnd');
    await expect(shown(page)).toHaveText('Sous-sol'); await expect(viewer(page).locator('.lift')).not.toHaveAttribute('data-held');
    await expect(viewer(page).locator('[data-room="garage"]')).toBeAttached();
  });
});

test('on a wide screen every floor says its state beside its stop, and the ambiance stays from floor to floor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  await expect(stops(page).nth(1)).toContainText('2 lumières allumées'); await expect(stops(page).nth(3)).toContainText('1 lumière allumée');
  const nexus = page.locator('mp-nexus-view-v2').first();
  await nexus.locator('.smode', { hasText: 'Climat' }).click();
  // The word also opens its setting; touched again, it leaves the house as it shows it.
  await expect(nexus.locator('mp-nexus-compass .said')).toContainText('Climat');
  await nexus.locator('.smode', { hasText: 'Climat' }).click();
  await expect(nexus.locator('mp-nexus-compass')).toHaveCount(0);
  await expect(stops(page).nth(1)).toContainText('19,2–22,6');
  const at = await middle(page, 3); await page.mouse.click(at.x, at.y);
  await expect(shown(page)).toHaveText('Sous-sol');
  await expect(nexus.locator('.smode', { hasText: 'Climat' })).toHaveAttribute('aria-pressed', 'true');
  // The names keep clear of the house and of the clock.
  await expect(async () => {
    const tells = await viewer(page).locator('.lift .tell').evaluateAll(all => all.map(el => el.getBoundingClientRect()).map(r => [r.left, r.top, r.right]));
    for (const [left, top, right] of tells) { expect(left).toBeGreaterThan(40); expect(top).toBeGreaterThan(150); expect(right).toBeLessThan(270); }
  }).toPass({ timeout: 15_000 });
  // Reached from the keyboard too; a room hides the lift, the house brings it back.
  await stops(page).nth(2).focus(); await page.keyboard.press('Enter'); await expect(shown(page)).toHaveText('Rez-de-chaussée');
  await viewer(page).locator('[data-room="living"] > button').first().evaluate(el => (el as HTMLElement).click());
  await expect(viewer(page).locator('.lift')).toBeHidden();
  await page.keyboard.press('Escape'); await expect(viewer(page).locator('.lift')).toBeVisible();
});

test('the floors stand on one another, and only the floor opened is drawn', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '=uneven');
  type Drawn = HTMLElement & { scene: { shownLevels: { floor: { id: string; elevation: number; height: number } }[]; clouds: unknown[] } };
  const drawn = () => viewer(page).evaluate(el => ({ points: (el as Drawn).scene.clouds.length, floors: (el as Drawn).scene.shownLevels.map(({ floor }) => ({ id: floor.id, foot: floor.elevation, top: floor.elevation + floor.height })).sort((a, b) => a.foot - b.foot) }));
  const { floors: house, points } = await drawn(); expect(house).toHaveLength(3); expect(points).toBeGreaterThan(3);
  for (let i = 1; i < 3; i++) { expect(house[i]!.foot - house[i - 1]!.top).toBeGreaterThan(0); expect(house[i]!.foot - house[i - 1]!.top).toBeLessThan(.1); }
  const at = await middle(page, 2); await page.mouse.click(at.x, at.y);
  await expect.poll(async () => (await drawn()).floors.map(f => f.id)).toEqual(['ground']);
  // Its points went with the whole house, and come back with it.
  expect((await drawn()).points).toBe(0);
  const all = await middle(page, 0); await page.mouse.click(all.x, all.y);
  await expect.poll(async () => (await drawn()).points).toBe(points);
});

test('a floor is placed in the house from the Studio', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/?spatial&studio&floors=uneven');
  const editor = page.locator('mp-spatial-editor'), shift = () => editor.evaluate(el => (el as HTMLElement & { draft: { floors: { shift?: number[] }[] } }).draft.floors.map(f => f.shift));
  await editor.getByRole('navigation', { name: 'Niveau à modifier' }).getByRole('button', { name: 'Étage' }).click();
  await editor.getByText('Placer le niveau dans la maison').click();
  await editor.getByRole('button', { name: 'Vers la gauche ou la droite (m) +' }).click();
  expect((await shift())[2]).toEqual([.1, 0]);
  await editor.getByLabel('Vers l’avant ou l’arrière (m)', { exact: true }).fill('-1.2'); await page.keyboard.press('Tab');
  expect((await shift())[2]).toEqual([.1, -1.2]);
  // The other floors are seen while this one moves.
  await expect(editor.locator('.workspace mp-spatial-viewer [data-floor]')).toHaveCount(3);
  await editor.getByRole('button', { name: 'Remettre à sa place d’origine' }).click(); expect((await shift())[2]).toBeUndefined();
});

test('the whole house hides the lines behind its floors, an open floor shows its inside', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  // The bodies that hide without being seen, and how high the colour of a room lies: on its own floor, seen through the walls.
  const seen = (room: string) => viewer(page).evaluate((el, id) => {
    const scene = (el as unknown as { scene: { group: { traverse(visit: (o: { isMesh?: boolean; material: { colorWrite: boolean; depthWrite: boolean } }) => void): void }; rooms: Map<string, { surface: { position: { y: number } } }> } }).scene; let bodies = 0;
    scene.group.traverse(o => { if (o.isMesh && o.material.colorWrite === false && o.material.depthWrite) bodies++; });
    return { bodies: bodies > 0, height: Math.round([...scene.rooms].find(([key]) => key.endsWith(id))![1].surface.position.y * 100) / 100 };
  }, room);
  const whole = await seen('living'); expect(whole.bodies).toBe(true);
  const at = await middle(page, 2); await page.mouse.click(at.x, at.y);
  await expect(shown(page)).toHaveText('Rez-de-chaussée');
  const alone = await seen('living'); expect(alone.bodies).toBe(false); expect(whole.height).toBeCloseTo(alone.height, 1);
});
