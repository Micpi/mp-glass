import { expect, test, type Page } from '@playwright/test';

type Piece = { id: string; kind: string; at: [number, number]; rotation?: number };
type Room = { id: string; name: string; furniture?: Piece[]; openings?: { id: string; side: number; at: number }[]; media?: { id: string; at: [number, number] }[]; laundry?: { id: string; at: [number, number]; rotation?: number }[]; polygon: [number, number][] };
type Editor = HTMLElement & { draft: { floors: { rooms: Room[] }[] } };
type Vector = { x: number; y: number; z: number; set(x: number, y: number, z: number): Vector; clone(): Vector; project(c: unknown): Vector };
type Viewer = HTMLElement & { scene: { camera: { position: Vector }; tween: number; renderer: { domElement: HTMLCanvasElement } } };
const living = (page: Page) => page.locator('mp-spatial-editor').evaluate(el => (el as Editor).draft.floors[0]!.rooms[0]!.furniture ?? []);
const piece = async (page: Page, kind: string) => (await living(page)).find(i => i.kind === kind)!;
/** Where a point of the plan is on the screen, once the camera has stopped. */
const screen = async (page: Page, [x, z]: readonly [number, number], y = .02) => {
  const viewer = page.locator('.workspace mp-spatial-viewer');
  await expect.poll(() => viewer.evaluate(el => (el as Viewer).scene.tween)).toBe(0);
  return viewer.evaluate((el, [x, y, z]) => { const { camera, renderer } = (el as Viewer).scene, p = camera.position.clone().set(x!, y!, z!).project(camera), box = renderer.domElement.getBoundingClientRect(); return { x: box.left + (p.x + 1) / 2 * box.width, y: box.top + (1 - p.y) / 2 * box.height }; }, [x, y, z]);
};
const camera = (page: Page) => page.locator('.workspace mp-spatial-viewer').evaluate(el => { const p = (el as Viewer).scene.camera.position; return [p.x, p.y, p.z].map(v => v.toFixed(3)).join(); });
async function open(page: Page) {
  await page.goto('/?spatial&studio&furnished');
  await page.getByRole('tab', { name: /^Mobilier/ }).click();
  const viewer = page.locator('.workspace mp-spatial-viewer'), bar = viewer.getByRole('toolbar', { name: 'Ranger les meubles' });
  await expect(bar).toContainText('Glissez un meuble'); await viewer.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' })); await page.waitForTimeout(700);
  return bar;
}

test('furniture is dragged, turned, put back and removed on the plan with the mouse', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const bar = await open(page), before = await piece(page, 'coffee_table'), still = await camera(page);
  const from = await screen(page, before.at, .4), to = await screen(page, [3.4, 3.2], .4);
  await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 4 });
  // Nothing is written before it is let go, and the house does not turn.
  expect(await piece(page, 'coffee_table')).toEqual(before); await page.mouse.up();
  await expect.poll(async () => (await piece(page, 'coffee_table')).at[0]).toBeCloseTo(3.4, 0);
  expect((await piece(page, 'coffee_table')).at[1]).toBeCloseTo(3.2, 0); expect(await camera(page)).toBe(still); await expect(bar).toContainText('Table basse');
  await page.screenshot({ path: test.info().outputPath('dragged.png') });
  // Pulled through a wall, it stays along it.
  const there = await screen(page, (await piece(page, 'coffee_table')).at, .4), out = await screen(page, [3.4, 6], .4);
  await page.mouse.move(there.x, there.y); await page.mouse.down(); await page.mouse.move(out.x, out.y, { steps: 8 }); await page.mouse.up();
  await expect.poll(async () => (await piece(page, 'coffee_table')).at[1]).toBeCloseTo(3.65, 1);
  // The knob of the ring turns it by steps.
  const table = await piece(page, 'coffee_table');
  await bar.getByRole('button', { name: 'Annuler' }).click(); await expect.poll(async () => (await piece(page, 'coffee_table')).at[1]).not.toBe(table.at[1]);
  const now = await piece(page, 'coffee_table'), reach = Math.hypot(1.1, .6) / 2 + .16, knob = await screen(page, [now.at[0], now.at[1] + reach]), side = await screen(page, [now.at[0] - reach, now.at[1]]);
  await page.mouse.move(knob.x, knob.y); await page.mouse.down(); await page.mouse.move(side.x, side.y, { steps: 8 }); await page.mouse.up();
  await expect.poll(async () => (await piece(page, 'coffee_table')).rotation).toBe(90);
  await bar.getByRole('button', { name: 'Tourner Table basse' }).click(); await expect.poll(async () => (await piece(page, 'coffee_table')).rotation).toBe(180);
  await bar.getByRole('button', { name: 'Retirer Table basse' }).click(); await expect.poll(async () => (await living(page)).map(i => i.kind)).not.toContain('coffee_table');
  await bar.getByRole('button', { name: 'Annuler' }).click(); await expect.poll(async () => (await piece(page, 'coffee_table')).rotation).toBe(180);
  // Outside this tab the furniture is out of reach again: the same gesture turns the house.
  await page.getByRole('tab', { name: 'Équipements' }).click(); await expect(bar).toHaveCount(0);
  const last = await piece(page, 'sofa'), sofa = await screen(page, last.at, .4), view = await camera(page);
  await page.mouse.move(sofa.x, sofa.y); await page.mouse.down(); await page.mouse.move(sofa.x + 90, sofa.y + 10, { steps: 5 }); await page.mouse.up();
  expect(await piece(page, 'sofa')).toEqual(last); expect(await camera(page)).not.toBe(view);
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('a finger moves a piece, and still turns the house beside it', async ({ page }) => {
    const bar = await open(page), viewer = page.locator('.workspace mp-spatial-viewer');
    // The list stands far under the plan on a phone: a button goes back up to it.
    await page.getByRole('button', { name: 'Ranger les meubles' }).click(); await expect(bar).toBeInViewport(); await expect.poll(() => viewer.evaluate(el => Math.round(el.getBoundingClientRect().top))).toBeLessThan(30); await page.waitForTimeout(400);
    const client = await page.context().newCDPSession(page), before = await piece(page, 'armchair');
    const swipe = async (a: { x: number; y: number }, b: { x: number; y: number }) => {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
      for (let i = 1; i <= 8; i++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (b.x - a.x) * i / 8, y: a.y + (b.y - a.y) * i / 8 }] });
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const still = await camera(page), top = await viewer.evaluate(el => el.getBoundingClientRect().top);
    await swipe(await screen(page, before.at, .5), await screen(page, [3.6, 3.2], .5));
    await expect.poll(async () => (await piece(page, 'armchair')).at[1]).toBeCloseTo(3.2, 0);
    expect(await camera(page)).toBe(still); expect(Math.abs(await viewer.evaluate(el => el.getBoundingClientRect().top) - top)).toBeLessThan(2);
    await page.screenshot({ path: test.info().outputPath('finger.png') });
    const after = await living(page), floor = await screen(page, [1.2, 3.6]);
    await swipe(floor, { x: floor.x + 70, y: floor.y + 6 }); await expect.poll(() => camera(page)).not.toBe(still); expect(await living(page)).toEqual(after);
  });
});

test('doors, windows, televisions and machines are moved from the Studio, never from the dashboard', async ({ page }) => {
  test.slow(); await page.setViewportSize({ width: 1440, height: 1000 }); await open(page);
  const viewer = page.locator('.workspace mp-spatial-viewer'), bar = viewer.getByRole('toolbar', { name: 'Déplacer au doigt' });
  const room = () => page.locator('mp-spatial-editor').evaluate(el => (el as Editor).draft.floors[0]!.rooms[0]!);
  const drag = async (a: { x: number; y: number }, b: { x: number; y: number }) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await page.mouse.move(b.x, b.y, { steps: 4 }); };
  await page.getByRole('tab', { name: /^Ouvertures/ }).click(); await expect(bar).toContainText('le long des murs');
  const { openings, polygon } = await room(), window = openings![0]!, a = polygon[window.side]!, b = polygon[(window.side + 1) % polygon.length]!, spot = (t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const still = await camera(page), to = window.at > .5 ? .3 : .7;
  await drag(await screen(page, spot(window.at), 1.1), await screen(page, spot(to), 1.1)); await page.screenshot({ path: test.info().outputPath('window.png') }); await page.mouse.up();
  await expect.poll(async () => (await room()).openings![0]!.at).toBeCloseTo(to, 1); expect(await camera(page)).toBe(still);
  await expect(bar.getByRole('button', { name: 'Tourner' })).toHaveCount(0);
  await bar.getByRole('button', { name: 'Annuler' }).click(); await expect.poll(async () => (await room()).openings![0]!.at).toBe(window.at);
  await page.getByRole('tab', { name: /^Médias/ }).click(); await expect(bar).toContainText('Glissez un appareil');
  const tv = (await room()).media![0]!; await drag(await screen(page, tv.at, 1.1), await screen(page, [3.6, 3.4], 1.1)); await page.screenshot({ path: test.info().outputPath('tv.png') }); await page.mouse.up();
  await expect.poll(async () => (await room()).media![0]!.at[0]).toBeCloseTo(3.6, 0); expect((await room()).media![0]!.at[1]).toBeGreaterThan(3);
  await page.getByRole('button', { name: 'Lave-linge', exact: true }).click(); await viewer.getByRole('button', { name: 'Annuler' }).click(); await expect(bar).toBeVisible(); await page.waitForTimeout(700);
  await viewer.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' })); await page.waitForTimeout(300);
  const washer = (await room()).laundry![0]!; await drag(await screen(page, washer.at, .5), await screen(page, [1.2, 3], .5)); await page.screenshot({ path: test.info().outputPath('washer.png') }); await page.mouse.up();
  await expect.poll(async () => (await room()).laundry![0]!.at[1]).toBeCloseTo(3, 0);
  await bar.getByRole('button', { name: /^Tourner/ }).click(); await expect.poll(async () => (await room()).laundry![0]!.rotation).toBe(270);
  await bar.getByRole('button', { name: /^Retirer/ }).click(); await expect.poll(async () => (await room()).laundry?.length ?? 0).toBe(0);
  await bar.getByRole('button', { name: 'Annuler' }).click(); await expect.poll(async () => (await room()).laundry?.[0]?.rotation).toBe(270);
  // The dashboard shows the same plan without anything to move.
  await page.goto('/?spatial&furnished'); const shown = page.locator('mp-spatial-viewer').first(); await expect(shown).toBeVisible();
  await expect(shown.getByRole('toolbar', { name: /Ranger|Déplacer/ })).toHaveCount(0); expect(await shown.evaluate(el => el.hasAttribute('arranging'))).toBe(false);
});
