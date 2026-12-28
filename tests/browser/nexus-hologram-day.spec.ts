import { test, expect as base, type Page } from '@playwright/test';

// The hologram is drawn without a graphics card here: on a busy computer its first image alone can take seven seconds.
const expect = base.configure({ timeout: 15_000 });
test.describe.configure({ timeout: 90_000 });

type State = { entity_id: string; state: string; attributes: Record<string, unknown> };
type View = HTMLElement & { hass: { states: Record<string, State>; callWS: (m: Record<string, unknown>) => Promise<unknown> } };
const nexus = (page: Page) => page.locator('mp-nexus-view-v2').first();
const open = async (page: Page, look: Record<string, unknown> = { planStyle: 'hologram' }) => {
  await page.addInitScript(look => localStorage.setItem('mp-nexus.appearance', JSON.stringify(look)), look);
  await page.goto('/?spatial&v2');
  await expect(nexus(page).locator('.plan3d mp-spatial-viewer canvas').first()).toBeVisible();
};
const set = (page: Page, states: State[]) => nexus(page).evaluate((el, states) => { const view = el as View; view.hass = { ...view.hass, states: { ...view.hass.states, ...Object.fromEntries(states.map(s => [s.entity_id, s])) } }; }, states);
const weather = (state: string): State => ({ entity_id: 'weather.maison', state, attributes: { friendly_name: 'Maison', temperature: 8 } });
const scene = (state: string, targets = ['light.circuit_0']): State => ({ entity_id: 'scene.soiree', state, attributes: { friendly_name: 'Soirée', entity_id: targets } });
/** Pictures the weather drew in 600 ms. */
const drawn = (page: Page) => page.evaluate(async () => {
  const proto = CanvasRenderingContext2D.prototype, clear = proto.clearRect; let n = 0;
  proto.clearRect = function (...a) { if ((this.canvas.getRootNode() as ShadowRoot).host?.localName === 'mp-nexus-sky') n++; return clear.apply(this, a); };
  await new Promise(done => setTimeout(done, 600)); proto.clearRect = clear; return n;
});

test('the rain falls behind the page, and nothing is drawn under a clear sky', async ({ page }) => {
  await open(page);
  const sky = nexus(page).locator('mp-nexus-sky');
  await expect(sky).toHaveCount(1);
  await expect(sky.locator('canvas')).toHaveCount(0);
  await set(page, [weather('rainy')]);
  await expect(sky.locator('canvas')).toHaveCount(1);
  // Without a graphics card, the first moments draw only two or three pictures.
  await expect.poll(() => drawn(page)).toBeGreaterThan(2);
  expect(await sky.evaluate(el => [getComputedStyle(el).pointerEvents, getComputedStyle(el).zIndex])).toEqual(['none', '-1']);
  await set(page, [weather('sunny')]);
  await expect(sky.locator('canvas')).toHaveCount(0);
  expect(await drawn(page)).toBe(0);
});

test('the weather stays still with effects off, and away without the hologram or its switch', async ({ page }) => {
  await open(page, { planStyle: 'hologram', motion: false });
  await set(page, [weather('pouring')]);
  await expect(nexus(page).locator('mp-nexus-sky')).toHaveCount(1);
  await expect(nexus(page).locator('mp-nexus-sky canvas')).toHaveCount(0);
  for (const look of [{}, { planStyle: 'hologram', photoWeather: false }]) {
    const other = await page.context().newPage();
    await open(other, look); await set(other, [weather('pouring')]);
    await expect(nexus(other).locator('mp-nexus-sky')).toHaveCount(0);
    await other.close();
  }
});

test('Personnaliser turns the weather off and on again', async ({ page }) => {
  await open(page);
  await page.goto('/plus?spatial&v2');
  await nexus(page).getByRole('button', { name: /^Personnaliser/ }).click();
  const choice = nexus(page).getByRole('switch', { name: 'Lumière et météo sur la photo' });
  const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('mp-nexus.appearance') ?? '{}').photoWeather);
  await expect(choice).toHaveAttribute('aria-checked', 'true');
  await choice.click(); await expect(choice).toHaveAttribute('aria-checked', 'false'); expect(await kept()).toBe(false);
  await choice.click(); await expect(choice).toHaveAttribute('aria-checked', 'true'); expect(await kept()).toBeUndefined();
});

for (const [width, height] of [[1440, 900], [820, 1180], [390, 844], [844, 390]] as const) {
  test(`the day is a strip to run along at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await open(page);
    await set(page, [scene('unknown')]);
    await nexus(page).evaluate(el => { const view = el as View, callWS = view.hass.callWS; view.hass = { ...view.hass, callWS: async m => {
      const answer = await callWS(m); if (m.type !== 'history/history_during_period') return answer;
      const from = Date.parse(String(m.start_time)), ran = from + (Date.parse(String(m.end_time)) - from) * .86;
      return { ...answer as object, 'scene.soiree': [{ s: 'unknown', lu: from / 1000 }, { s: new Date(ran).toISOString(), lu: ran / 1000 }] };
    } }; });
    const full = nexus(page).locator('.shome'), sky = nexus(page).locator('mp-nexus-sky');
    const past = full.getByRole('button', { name: 'Revoir les dernières 24 h' });
    // On a phone the history waits behind the edge of the ring: slid by one step, it comes into sight.
    if (width < 600) { await page.waitForTimeout(900); const bar = (await full.locator('.sbar').boundingBox())!, y = bar.y + bar.height - 30; await page.mouse.move(width * .75, y); await page.mouse.down(); await page.mouse.move(width * .75 - 50, y, { steps: 8 }); await page.waitForTimeout(120); await page.mouse.up(); await expect(past).toHaveCSS('opacity', '1'); }
    await past.click();
    const slider = full.getByRole('slider', { name: 'Moment affiché' });
    await expect(slider).toBeVisible();
    const day = full.locator('mp-nexus-day'), panel = (await full.locator('.sday').boundingBox())!, strip = (await slider.boundingBox())!;
    expect(panel.x).toBeGreaterThanOrEqual(0); expect(panel.x + panel.width).toBeLessThanOrEqual(width); expect(panel.y + panel.height).toBeLessThanOrEqual(height);
    expect((await full.locator('.stage-plan').boundingBox())!.height).toBe(height);
    expect(strip.height).toBeGreaterThanOrEqual(44);
    // The evening scene of the demonstration house, at 86 % of the day.
    const bounds = await slider.evaluate((e: HTMLInputElement) => [Number(e.min), Number(e.max)]);
    await slider.fill(String(bounds[0]! + Math.round((bounds[1]! - bounds[0]!) * .86 / 60_000) * 60_000));
    await expect(day.locator('.tip')).toContainText('Scène « Soirée »');
    // The night of that hour is on the photo, whatever the live hour.
    const dark = () => sky.evaluate(e => (e as HTMLElement & { dusk: number }).dusk);
    await expect.poll(dark).toBeGreaterThan(.5);
    await slider.fill(String(bounds[0]! + Math.round((bounds[1]! - bounds[0]!) * .6 / 60_000) * 60_000));
    await expect.poll(dark).toBe(0);
    await expect(sky.locator('canvas')).toHaveCount(1);
    const before = Number(await slider.inputValue());
    await day.getByRole('button', { name: 'Faire défiler la journée' }).click();
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(before);
    await day.getByRole('button', { name: 'Arrêter le défilement' }).click();
    const stopped = await slider.inputValue(); await page.waitForTimeout(300); expect(await slider.inputValue()).toBe(stopped);
    await full.getByRole('button', { name: 'Retour au direct' }).first().click();
    await expect(day).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('the strip also serves the usual plan, without the weather', async ({ page }) => {
  await open(page, {});
  await nexus(page).getByRole('button', { name: 'Plan en plein écran', exact: true }).first().click();
  await nexus(page).getByRole('button', { name: 'Revoir les dernières 24 h' }).click();
  await expect(nexus(page).locator('.full mp-nexus-day')).toBeVisible();
  await expect(nexus(page).locator('.full mp-nexus-sky canvas')).toHaveCount(0);
});

test('a scene crosses the hologram once Home Assistant has run it, never before', async ({ page }) => {
  await open(page);
  await set(page, [scene('unknown')]);
  await nexus(page).locator('.plan3d mp-spatial-viewer').first().evaluate(el => {
    const viewer = el as HTMLElement & { playScene: (ids: string[], color: string) => boolean }, play = viewer.playScene.bind(viewer), seen: [string[], boolean][] = [];
    (window as unknown as { waves: typeof seen }).waves = seen;
    viewer.playScene = (ids, color) => { const done = play(ids, color); seen.push([ids, done]); return done; };
  });
  const waves = () => page.evaluate(() => (window as unknown as { waves: [string[], boolean][] }).waves);
  await set(page, [weather('cloudy')]); await set(page, [scene('unavailable')]); await set(page, [scene('2026-09-12T18:00:00+00:00')]);
  // Coming back from « unavailable » is not a run.
  await page.waitForTimeout(100); expect(await waves()).toEqual([]);
  await set(page, [scene('2026-09-12T20:00:00+00:00')]);
  await expect.poll(waves).toEqual([[['light.circuit_0'], true]]);
  await set(page, [scene('2026-09-12T20:01:00+00:00', ['light.nowhere'])]);
  await expect.poll(waves).toEqual([[['light.circuit_0'], true], [['light.nowhere'], false]]);
});

test('the scenes are at hand behind the sphere of the house', async ({ page }) => {
  await open(page); await set(page, [scene('unknown')]);
  await nexus(page).evaluate(el => { const view = el as View & { hass: { callService: unknown } }; const calls: unknown[] = []; (window as unknown as { calls: unknown[] }).calls = calls; view.hass = { ...view.hass, callService: async (...a: unknown[]) => { calls.push(a.slice(0, 3)); } } as never; });
  await nexus(page).getByRole('button', { name: 'Nexus : parler ou régler la maison' }).click();
  await nexus(page).locator('mp-nexus-compass').getByRole('button', { name: 'Scènes', exact: true }).click();
  await nexus(page).locator('.sscenes > mp-nexus-fan').getByRole('button', { name: 'Soirée' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { calls: unknown[] }).calls)).toEqual([['scene', 'turn_on', { entity_id: 'scene.soiree' }]]);
});

test('fog stays in the distance: the foreground of the photo keeps its blacks', async ({ page }) => {
  await page.clock.setSystemTime(new Date('2026-12-25T09:30:00Z')); await open(page);
  const photo = nexus(page).locator('mp-nexus-daylight canvas');
  await expect(nexus(page).locator('mp-nexus-daylight canvas.on')).toBeVisible({ timeout: 15_000 });
  /** How dark the darkest tenth is, and how light the middle is, in a part of the photo given from 0 to 1. */
  const tones = (box: number[]) => photo.evaluate((el, [x, y, w, h]) => {
    const from = el as HTMLCanvasElement, c = document.createElement('canvas'); c.width = 120; c.height = 80;
    const g = c.getContext('2d')!; g.drawImage(from, x! * from.width, y! * from.height, w! * from.width, h! * from.height, 0, 0, 120, 80);
    const d = g.getImageData(0, 0, 120, 80).data, l = Array.from({ length: 9600 }, (_, i) => .2126 * d[i * 4]! + .7152 * d[i * 4 + 1]! + .0722 * d[i * 4 + 2]!).sort((a, b) => a - b);
    return { dark: l[960]!, middle: l[4800]! };
  }, box);
  const near = [.3, .75, .7, .25], sea = [0, .37, .2, .06];
  await set(page, [weather('sunny')]); await page.waitForTimeout(400); const clear = await tones(near), open0 = await tones(sea);
  await set(page, [weather('fog')]); await page.waitForTimeout(400); const fog = await tones(near), hazy = await tones(sea);
  expect(clear.dark).toBeLessThan(30); expect(fog.dark).toBeLessThan(clear.dark + 8);
  expect(hazy.middle).toBeGreaterThan(open0.middle + 8);
  expect(await nexus(page).locator('mp-nexus-sky .fog').evaluate(el => (el as HTMLElement).style.opacity)).toBe('0');
});

type Stage = HTMLElement & { scene: { flowing: boolean; weather?: { now: { rain: number; snow: number; wind: number }; group: { children: { visible: boolean }[] } }; openingStates: Map<string, { open: boolean }>; openingParts: Map<string, { covers: Map<string, { style: string; group: { children: { userData: { drape?: object }; geometry: { getAttribute(name: string): { count: number; getZ(i: number): number } } }[] } }> }> } };
const house = (page: Page) => nexus(page).locator('.plan3d mp-spatial-viewer').first();
const onHouse = (page: Page) => house(page).evaluate(el => { const { scene } = el as unknown as Stage; return { moving: scene.flowing, shown: scene.weather?.group.children.filter(c => c.visible).length ?? 0, ...scene.weather?.now }; });

test('the weather reaches the house: rain on its walls, then snow that settles', async ({ page }) => {
  await open(page);
  expect((await onHouse(page)).shown).toBe(0);
  await set(page, [weather('pouring')]);
  await expect.poll(async () => (await onHouse(page)).rain ?? 0).toBeGreaterThan(.3);
  expect((await onHouse(page)).moving).toBe(true);
  await set(page, [weather('snowy')]);
  await expect.poll(async () => (await onHouse(page)).snow ?? 0, { timeout: 40_000 }).toBeGreaterThan(.2);
  await set(page, [weather('sunny')]);
  await expect.poll(async () => (await onHouse(page)).shown, { timeout: 60_000 }).toBe(0);
});

test('with effects off the snow lies on the house and nothing moves', async ({ page }) => {
  await open(page, { planStyle: 'hologram', motion: false });
  await set(page, [weather('snowy')]);
  await expect.poll(async () => (await onHouse(page)).snow ?? 0).toBe(1);
  expect((await onHouse(page)).shown).toBeGreaterThan(0);
  expect((await onHouse(page)).moving).toBe(false);
});

test('the curtains move with the wind, more at an open window', async ({ page }) => {
  test.slow();
  await open(page);
  const sway = () => house(page).evaluate(el => Math.max(...[...(el as unknown as Stage).scene.openingParts.values()].flatMap(p => [...p.covers.values()]).filter(c => c.style === 'curtain').flatMap(c => c.group.children).filter(c => c.userData.drape).flatMap(c => { const at = c.geometry.getAttribute('position'); return Array.from({ length: at.count }, (_, i) => Math.abs(at.getZ(i))); })));
  expect(await sway()).toBeLessThan(.001);
  await set(page, [weather('windy')]);
  await expect.poll(sway, { timeout: 30_000 }).toBeGreaterThan(.02);
  expect(await sway()).toBeLessThan(.25);
  // The demo's bay window has no contact sensor: it is told open here, again each time since the page may tell the scene anew.
  await expect.poll(async () => {
    await house(page).evaluate(async el => { const { scene } = el as unknown as Stage; for (let i = 0; i < 20; i++) { for (const state of scene.openingStates.values()) state.open = true; await new Promise(done => setTimeout(done, 25)); } });
    return sway();
    // A slow machine draws few frames, and the wind rises frame after frame.
  }, { timeout: 20_000 }).toBeGreaterThan(.25);
});
