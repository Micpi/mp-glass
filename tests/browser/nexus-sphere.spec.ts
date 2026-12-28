import { test, expect as base, type Page } from '@playwright/test';

const expect = base.configure({ timeout: 15_000 });
test.describe.configure({ timeout: 90_000 });
type State = { entity_id: string; state: string; attributes: Record<string, unknown> };
type View = HTMLElement & { hass: { states: Record<string, State>; callService: (...a: unknown[]) => Promise<unknown> } };
const nexus = (page: Page) => page.locator('mp-nexus-view-v2').first();
const lamp = (id: string, on: boolean, brightness = 200) => ({ entity_id: id, state: on ? 'on' : 'off', attributes: on ? { brightness } : {} });
const scene = (id: string, name: string, icon: string, entities: unknown[]) => ({ id, name, icon, entities, transition: 0, entity_id: `scene.mp_nexus_${id}`, revision: 1, editable: true });
const FIVE = [scene('matin', 'Matin', 'sun', [lamp('light.circuit_0', true)]), scene('cinema', 'Cinéma', 'tv', [lamp('light.circuit_0', true, 40), lamp('light.circuit_1', false)]), scene('nuit', 'Nuit', 'moon', [lamp('light.circuit_0', false), lamp('light.circuit_1', false)]), scene('diner', 'Dîner', 'kitchen', [lamp('light.circuit_1', true)]), scene('musique', 'Musique', 'music', [lamp('light.circuit_1', true)])];
const open = async (page: Page, scenes = FIVE) => {
  await page.addInitScript(scenes => { localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram' })); localStorage.setItem('mp-nexus.demo.scenes', JSON.stringify(scenes)); }, scenes);
  await page.clock.setSystemTime(new Date(2026, 11, 26, 22, 10)); await page.goto('/?spatial&v2');
  await expect(nexus(page).locator('.plan3d mp-spatial-viewer canvas').first()).toBeVisible();
  // Two lamps on, nothing playing; every order is noted, and still carried out by the demo.
  await nexus(page).evaluate(el => {
    const v = el as View, st = { ...v.hass.states }, hass = v.hass, send = hass.callService, calls: unknown[] = []; (window as unknown as { calls: unknown[] }).calls = calls;
    for (const id in st) if (id.startsWith('media_player.') || id.startsWith('light.')) st[id] = { ...st[id]!, state: 'off' };
    for (const [id, brightness] of [['light.circuit_0', 204], ['light.circuit_1', 102]] as const) st[id] = { ...st[id]!, state: 'on', attributes: { ...st[id]!.attributes, brightness, supported_color_modes: ['brightness'], color_mode: 'brightness' } };
    const demo = (window as unknown as { demo: { hass: View['hass'] } }).demo.hass; demo.states = st; const known = demo.callService; void send;
    demo.callService = async (...a) => { calls.push(a); return known(...a); }; v.hass = { ...demo };
  });
};
const calls = (page: Page) => page.evaluate(() => (window as unknown as { calls: [string, string, Record<string, unknown>][] }).calls);
const sphere = (page: Page) => nexus(page).locator('.sorb');
const fan = (page: Page) => nexus(page).locator('.sscenes > mp-nexus-fan');
const compass = (page: Page) => nexus(page).locator('mp-nexus-compass');
const words = (page: Page) => compass(page).locator('.words'), places = (page: Page) => compass(page).locator('.places');
const word = (page: Page, name: string) => words(page).getByRole('button', { name, exact: true }), place = (page: Page, name: string) => places(page).getByRole('button', { name, exact: true });
/** A place shown as a point on the house, and the one at its middle. */
const point = (page: Page, name: string) => compass(page).locator('.spot').and(page.getByRole('button', { name, exact: true }));
/** The house has come to its place, and its points with it. */
const settled = async (page: Page, name: string, what = point(page, name)) => {
  // A sign waits on the sphere before it leaves: not moving yet is not being there.
  await expect.poll(() => what.evaluate(e => { const sign = e.closest('button') ?? e; return sign.getAnimations().filter(a => a.playState !== 'finished').length; })).toBe(0);
  let last = ''; await expect.poll(async () => { const now = JSON.stringify(await what.boundingBox()), still = now === last; last = now; return still; }, { intervals: [250] }).toBe(true); };
const scenesOut = async (page: Page) => { await sphere(page).click(); await word(page, 'Scènes').click(); };
const middle = async (page: Page, what = sphere(page)) => { const b = (await what.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; };
const shown = (page: Page, id: string) => nexus(page).locator('.stage-plan mp-spatial-viewer').evaluate((el, id) => (el as View).hass.states[id]!.state, id);

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`the scenes stand on an arc, one is seen before it runs and undone after, at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await open(page); await scenesOut(page);
    const signs = fan(page).getByRole('button'); await expect(signs).toHaveCount(5);
    // On a busy computer the signs may still be on their way out of the sphere.
    await expect.poll(() => signs.evaluateAll(all => all.flatMap(e => e.getAnimations()).filter(a => a.playState !== 'finished').length)).toBe(0);
    const at = await signs.evaluateAll(all => all.map(e => { const r = e.getBoundingClientRect(); return { name: e.getAttribute('aria-label'), l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
    // The one for the night stands in the middle, above the others; none is cut or covers another.
    expect(at[2]!.name).toBe('Nuit'); expect(Math.min(...at.map(a => a.t))).toBe(at[2]!.t); await expect(fan(page)).toContainText('Conseillée ce soir');
    for (const a of at) { expect(a.l).toBeGreaterThanOrEqual(0); expect(a.r).toBeLessThanOrEqual(width); expect(a.b).toBeLessThanOrEqual(height); }
    for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) expect(Math.min(a.r, b.r) - Math.max(a.l, b.l) > 8 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 8, `${a.name} / ${b.name}`).toBe(false);
    // Held, a scene shows on the house alone; slid away, it is given up.
    const cinema = fan(page).getByRole('button', { name: 'Cinéma' }), c = await middle(page, cinema);
    await page.mouse.move(c.x, c.y - 20); await page.mouse.down(); await expect(nexus(page).locator('.tip')).toHaveText('Aperçu : rien n’est encore commandé');
    await expect.poll(() => shown(page, 'light.circuit_1')).toBe('off'); await page.mouse.move(c.x, c.y - 140, { steps: 4 });
    await expect.poll(() => shown(page, 'light.circuit_1')).toBe('on'); await page.mouse.up(); expect(await calls(page)).toEqual([]);
    // Let go on it, it runs once; Nexus tells what changed and takes it back.
    await page.mouse.move(c.x, c.y - 20); await page.mouse.down(); await expect(cinema).toContainText('Relâchez pour lancer'); await page.mouse.up();
    await expect(nexus(page).locator('.sreply')).toContainText('Cinéma'); await expect(nexus(page).locator('.sreply')).toContainText('1 lumière éteinte');
    expect(await calls(page)).toEqual([['scene', 'turn_on', { entity_id: 'scene.mp_nexus_cinema' }]]);
    await nexus(page).locator('.sreply').getByRole('button', { name: 'Annuler' }).click(); await expect(nexus(page).locator('.sreply')).toContainText('Comme avant');
    expect((await calls(page))[1]).toMatchObject(['scene', 'apply', { entities: { 'light.circuit_0': { state: 'on', brightness: 204 }, 'light.circuit_1': { state: 'on', brightness: 102 } } }]);
    await expect.poll(() => shown(page, 'light.circuit_1')).toBe('on'); expect(errors).toEqual([]);
  });

  test(`a long press speaks; one slide chooses what, where and how much, at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await open(page); const { x, y } = await middle(page);
    await page.mouse.move(x, y); await page.mouse.down(); await expect(nexus(page).locator('.stalk')).toBeVisible(); await page.mouse.up();
    await page.waitForTimeout(200); await expect(nexus(page).locator('.stalk')).toBeVisible(); await expect(compass(page)).toHaveCount(0);
    await nexus(page).locator('.stalk').getByRole('button', { name: 'Fermer' }).click(); await expect(nexus(page).locator('.stalk')).toHaveCount(0);
    // Out of the sphere, over the word, then over a place: letting go there gives it its other state.
    // The finger leaves at once: drawn without a graphics card, a picture can last longer than a long press.
    const tell = (all: [string, number, number][]) => sphere(page).evaluate((el, all) => { for (const [type, clientX, clientY] of all) el.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: 'touch', button: type === 'pointermove' ? -1 : 0, clientX, clientY })); }, all);
    let last = { x, y }; const go = async (tx: number, ty: number, steps = 6) => { const from = last; last = { x: tx, y: ty }; await tell(Array.from({ length: steps }, (_, i): [string, number, number] => ['pointermove', from.x + (tx - from.x) * (i + 1) / steps, from.y + (ty - from.y) * (i + 1) / steps])); };
    const to = async (what: ReturnType<typeof word>, part = '.sign') => { const b = (await (part ? what.locator(part) : what).boundingBox())!; await go(b.x + b.width / 2, b.y + b.height / 2); };
    const up = () => tell([['pointerup', last.x, last.y]]);
    const out = async () => { last = { x: x - 12, y: y - 62 }; await tell([['pointerdown', x, y], ['pointermove', last.x, last.y]]); await expect(word(page, 'Lumières')).toBeVisible(); await settled(page, '', word(page, 'Lumières').locator('.sign')); await to(word(page, 'Lumières')); await expect(point(page, 'Salon')).toBeVisible(); await settled(page, 'Salon'); };
    // Let go in the same breath: staying there would measure.
    await out(); { const b = (await point(page, 'Salon').boundingBox())!, cx = b.x + b.width / 2, cy = b.y + b.height / 2; await tell([['pointermove', last.x, cy], ['pointermove', cx, cy], ['pointerup', cx, cy]]); }
    await expect(nexus(page).locator('.sreply')).toContainText('Salon'); await expect(nexus(page).locator('.sreply')).toContainText('1 lumière éteinte');
    expect(await calls(page)).toEqual([['light', 'turn_off', { entity_id: 'light.circuit_0' }]]); await expect(compass(page)).toHaveCount(0);
    await nexus(page).locator('.sreply').getByRole('button', { name: 'Annuler' }).click(); await expect.poll(() => shown(page, 'light.circuit_0')).toBe('on');
    // Resting on a place and going down measures: the house shows it, and the order leaves with the finger alone.
    await out(); await to(point(page, 'Salon'), ''); await expect(compass(page).locator('.beside')).toContainText('80 %'); const before = (await calls(page)).length;
    await go(last.x, last.y + 95); await expect(compass(page).locator('.beside')).toContainText('30 %'); expect((await calls(page)).length).toBe(before);
    await up(); await expect.poll(async () => (await calls(page)).slice(before)).toEqual([['light', 'turn_on', { entity_id: 'light.circuit_0', brightness_pct: 30 }]]);
    await expect(nexus(page).locator('.sreply')).toContainText('Lumière à 30 %');
    // Brought back to the sphere, the slide gives up.
    await out(); await go(x, y); await up(); await expect(compass(page)).toHaveCount(0); expect((await calls(page)).length).toBe(before + 1);
  });
}

test('inside a room the sphere reaches its devices first, then the whole house, and still opens the scenes', async ({ page }) => {
  await open(page); await nexus(page).locator('.stage-plan mp-spatial-viewer .room-marker[data-room="living"] > button').first().click(); await expect(nexus(page).locator('mp-nexus-room')).toBeVisible();
  await sphere(page).focus(); await page.keyboard.press('ArrowDown'); await expect(nexus(page).locator('.sreply.dial')).toContainText('Salon'); await expect.poll(async () => (await calls(page)).map(c => c[2].entity_id)).toEqual([['light.circuit_0']]);
  await sphere(page).click(); await word(page, 'Lumières').click(); await expect(place(page, 'Toute la pièce')).toHaveAttribute('aria-pressed', 'true'); await expect(place(page, 'Toute la maison')).toBeVisible();
  await compass(page).getByRole('button', { name: 'Retour' }).click(); await word(page, 'Scènes').click(); await expect(fan(page).getByRole('button', { name: 'Nuit' })).toBeVisible(); await expect(nexus(page).locator('mp-nexus-room')).toHaveCSS('opacity', '0');
  await page.keyboard.press('Escape'); await expect(nexus(page).locator('mp-nexus-room')).toHaveCSS('opacity', '1');
});

test('more scenes than the arc holds slide under the finger, without running any', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, [...FIVE, ...['Lecture', 'Apéritif', 'Départ'].map((name, i) => scene(`x${i}`, name, 'sofa', [lamp('light.circuit_0', true)]))]);
  await scenesOut(page); await page.waitForTimeout(800); const last = fan(page).getByRole('button', { name: 'Départ' }); await expect(last).toHaveCSS('opacity', '0');
  const c = await middle(page, fan(page).getByRole('button', { name: 'Nuit' }));
  for (let i = 0; i < 3; i++) { await page.mouse.move(c.x + 60, c.y - 20); await page.mouse.down(); await page.mouse.move(c.x - 130, c.y - 20, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(450); }
  await expect(last).toHaveCSS('opacity', '1'); expect(await calls(page)).toEqual([]); await expect(fan(page)).toHaveCount(1);
});

test('in an empty house left alight, the sphere offers to put everything out', async ({ page }) => {
  await open(page, []); await nexus(page).evaluate(el => { const v = el as View, demo = (window as unknown as { demo: { hass: View['hass'] } }).demo.hass; demo.states = Object.fromEntries(Object.entries(demo.states).map(([id, s]) => [id, id.startsWith('person.') ? { ...s, state: 'not_home' } : s])); v.hass = { ...demo }; });
  await scenesOut(page); await expect(fan(page)).toContainText('2 lumières restées allumées'); await fan(page).getByRole('button', { name: 'Tout éteindre' }).click();
  expect(await calls(page)).toEqual([['light', 'turn_off', { entity_id: ['light.circuit_0', 'light.circuit_1'] }]]);
  await expect(nexus(page).locator('.sreply')).toContainText('2 lumières éteintes');
});

test('the keyboard reaches the voice, the scenes and the lights', async ({ page }) => {
  await open(page); await sphere(page).focus(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  await expect(nexus(page).locator('.sreply.dial')).toContainText('50 %'); await expect.poll(async () => (await calls(page)).slice(-2).map(c => c[2].brightness_pct)).toEqual([67, 33]);
  await sphere(page).focus(); await page.keyboard.press('Enter'); await word(page, 'Scènes').focus(); await page.keyboard.press('Enter'); await fan(page).getByRole('button', { name: 'Matin' }).focus(); await page.keyboard.press('ArrowRight'); await expect(fan(page).getByRole('button', { name: 'Cinéma' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(fan(page)).toHaveCount(0);
  await sphere(page).focus(); await page.keyboard.press('Enter'); await word(page, 'Volets').focus(); await page.keyboard.press('Enter'); await expect(compass(page).getByRole('slider', { name: 'Volets · Toute la maison' })).toBeFocused(); await page.keyboard.press('Escape');
  await sphere(page).focus(); await page.keyboard.press('Enter'); await nexus(page).locator('.sscenes').getByRole('button', { name: 'Parler à Nexus' }).press('Enter'); await expect(nexus(page).locator('.stalk')).toBeVisible();
});

for (const [width, height] of [[390, 844], [320, 568], [844, 390], [820, 1180]] as const) {
  test.describe(`touched at ${width} × ${height}`, () => {
    test.use({ hasTouch: true, viewport: { width, height } });
    test('everything around the open sphere answers the finger', async ({ page }) => {
      await open(page); await sphere(page).tap(); const around = nexus(page).locator('.sscenes');
      await around.getByRole('button', { name: 'Parler à Nexus' }).tap(); await expect(nexus(page).locator('.stalk')).toBeVisible();
      await nexus(page).locator('.stalk').getByRole('button', { name: 'Fermer' }).tap(); await expect(nexus(page).locator('.stalk')).toHaveCount(0);
      await sphere(page).tap(); await word(page, 'Scènes').tap(); await around.getByRole('button', { name: 'Gérer les scènes' }).tap(); await expect(page.locator('mp-nexus-scenes').getByRole('dialog', { name: 'Scènes', exact: true })).toBeVisible();
      await page.keyboard.press('Escape'); await expect(page.locator('mp-nexus-scenes')).toHaveCount(0);
      // Each scene is reached at its sign, and the sphere folds them back.
      await sphere(page).tap(); await word(page, 'Scènes').tap(); await page.waitForTimeout(800); const signs = fan(page).getByRole('button');
      for (let i = 0; i < 5; i++) await signs.nth(i).locator('.sign').tap({ trial: true });
      await sphere(page).tap(); await expect(fan(page)).toHaveCount(0); await expect(word(page, 'Volets')).toBeVisible();
      // Touch after touch: a word, a room on the house, its commands; everything stays on the page and answers.
      await word(page, 'Volets').locator('.sign').tap(); await expect(point(page, 'Salon')).toBeVisible(); await settled(page, 'Salon');
      for (const el of await compass(page).locator('.tools button').all()) await el.tap({ trial: true });
      const texts = await compass(page).evaluate(el => { const all = [...el.shadowRoot!.querySelectorAll('.spot span,.said b,.tools button,.tale,.within')].map(e => { const q = document.createRange(); q.selectNodeContents(e); const r = q.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, n: e.textContent!.trim() }; }).filter(t => t.r > t.l);
        return { out: all.filter(t => t.l < 0 || t.r > innerWidth || t.t < 0 || t.b > innerHeight).map(t => t.n), met: all.flatMap((a, i) => all.slice(i + 1).filter(b => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 3).map(b => `${a.n} / ${b.n}`)) }; });
      expect(texts).toEqual({ out: [], met: [] });
      const touch = async (name: string) => { const { x, y } = await middle(page, point(page, name)); await page.touchscreen.tap(x, y); };
      const asked = (await calls(page)).length; await touch('Salon'); await expect(point(page, 'Salon')).toHaveAttribute('aria-pressed', 'true'); await compass(page).getByRole('button', { name: 'Ouvrir' }).tap(); await expect.poll(async () => (await calls(page)).slice(asked).map(c => c[1])).toContain('open_cover');
      await compass(page).getByRole('button', { name: 'Annuler' }).tap(); await expect.poll(async () => (await calls(page)).at(-1)!.slice(0, 2)).toEqual(['scene', 'apply']);
      // Touched again, the room opens on its own covers, all on the page; the sphere folds everything back, step by step.
      await touch('Salon'); await expect(point(page, 'Rideau')).toBeVisible(); await settled(page, 'Rideau');
      for (const name of await compass(page).locator('.spot span').all()) { const b = (await name.boundingBox())!; expect(b.x).toBeGreaterThanOrEqual(0); expect(b.y).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(width); }
      while (await compass(page).count()) { await sphere(page).tap(); await page.waitForTimeout(250); }
      // The ring of the lights can be taken again beside the sphere.
      await sphere(page).focus(); await page.keyboard.press('ArrowDown'); await expect(nexus(page).locator('.sdial')).toBeVisible();
      expect(await nexus(page).evaluate(el => { const o = el.shadowRoot!.querySelector('.sorb')!.getBoundingClientRect(); return el.shadowRoot!.elementFromPoint(o.x + o.width / 2 + Number(el.shadowRoot!.querySelector('.sdial .lit')!.getAttribute('r')), o.y + o.height / 2)?.getAttribute('class'); })).toBe('grab');
      await expect(nexus(page).locator('.sdial')).toHaveCount(0); const before = (await calls(page)).length;
      await sphere(page).tap(); await word(page, 'Scènes').tap(); await signs.nth(4).locator('.sign').tap(); await expect.poll(async () => (await calls(page)).slice(before).map(c => c[1])).toEqual(['turn_on']);
    });
  });
}

// ——— On the house itself ———
type Finger = (points: [number, number][], hold?: number) => Promise<void>;
/** The word chosen, the rooms stand on the house; `draw` leads a finger over the page. */
const pointed = async (page: Page, kind: string): Promise<Finger> => {
  await sphere(page).click(); await word(page, kind).click(); await expect(point(page, 'Salon')).toBeVisible(); await settled(page, 'Salon');
  return async (points, hold = 0) => { await page.mouse.move(...points[0]!); await page.mouse.down(); for (const p of points.slice(1)) await page.mouse.move(...p, { steps: 5 }); if (hold) await page.waitForTimeout(hold); await page.mouse.up(); };
};
const at = async (page: Page, name: string): Promise<[number, number]> => { const { x, y } = await middle(page, point(page, name)); return [x, y]; };
for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`rooms are touched or encircled together, then set on the sphere, at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await open(page); const draw = await pointed(page, 'Lumières'), said = compass(page).locator('.said b'), a = await at(page, 'Salon'), b = await at(page, 'Cuisine');
    await expect(said).toHaveText('Toute la maison'); await draw([a]); await expect(said).toHaveText('Salon'); await draw([b]); await expect(said).toHaveText('Salon + Cuisine'); await draw([a]); await expect(said).toHaveText('Cuisine');
    await compass(page).getByRole('button', { name: 'Toute la maison', exact: true }).click(); await expect(said).toHaveText('Toute la maison');
    const l = Math.min(a[0], b[0]) - 34, r = Math.max(a[0], b[0]) + 34, t = Math.min(a[1], b[1]) - 34, d = Math.max(a[1], b[1]) + 34, inside = await compass(page).locator('.spot').evaluateAll((all, [l, r, t, d]) => all.filter(e => { const q = e.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2; return x > l! && x < r! && y > t! && y < d!; }).length, [l, r, t, d]);
    await draw([[l, t], [r, t], [r, d], [l, d], [l, t + 6]]); await expect(said).toHaveText(inside > 2 ? `${inside} pièces` : 'Salon + Cuisine'); expect(await calls(page)).toEqual([]);
    // Slid from its centre, the sphere fills or empties; both rooms keep their balance and the menu stays.
    const o = await middle(page), within = compass(page).locator('.within'), before = parseInt((await within.textContent())!); await draw([[o.x, o.y], [o.x, o.y - 70], [o.x + 4, o.y - 72]]);
    await expect.poll(async () => (await calls(page)).length).toBeGreaterThan(1); const sent = (await calls(page)).filter(c => c[1] === 'turn_on').map(c => Number(c[2].brightness_pct)); expect(Math.max(...sent)).toBeGreaterThan(80); expect(parseInt((await within.textContent())!)).toBeGreaterThan(before);
    await expect(said).toBeVisible(); expect(errors).toEqual([]);
  });
  test(`a room is carried to another: its light is copied, and undone, at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await open(page); const draw = await pointed(page, 'Lumières'), a = await at(page, 'Salon'), b = await at(page, 'Cuisine');
    // Let go over nothing, nothing is asked.
    await draw([a, [(a[0] + b[0]) / 2, a[1] - 60], [a[0], a[1] - 90]]); expect(await calls(page)).toEqual([]);
    await draw([a, [(a[0] + b[0]) / 2, a[1] - 40], b]); await expect(nexus(page).locator('.sreply')).toContainText('Comme Salon'); const sent = await calls(page);
    expect(sent[0]!.slice(0, 2)).toEqual(['light', 'turn_on']); expect(sent[0]![2]).toMatchObject({ brightness_pct: 80 }); expect(JSON.stringify(sent)).not.toContain('circuit_0');
    await nexus(page).locator('.sreply').getByRole('button', { name: 'Annuler' }).click(); expect((await calls(page)).at(-1)).toMatchObject(['scene', 'apply', { entities: { 'light.circuit_1': { state: 'on', brightness: 102 } } }]);
  });
}

test('a room opens on its lamps, and one of them is set alone', async ({ page }) => {
  await open(page); const draw = await pointed(page, 'Lumières'), said = compass(page).locator('.said b'), b = await at(page, 'Cuisine');
  await draw([b]); await draw([b]); await expect(compass(page).locator('.spot.under')).toHaveAttribute('aria-label', 'Cuisine'); const lamps = compass(page).locator('.spot:not(.under)'); await expect(lamps).toHaveCount(2);
  const one = (await lamps.first().getAttribute('data-key'))!; await lamps.first().click(); await expect(said).not.toHaveText('Cuisine'); await compass(page).getByRole('slider').focus(); await page.keyboard.press('ArrowUp'); await expect.poll(async () => (await calls(page)).map(c => c[2].entity_id)).toEqual([one]);
  await sphere(page).click(); await expect(lamps.first()).toBeVisible(); await expect(said).toHaveText('Cuisine'); await expect(point(page, 'Salon')).toBeVisible();
});

test('music is carried only where a speaker can take it', async ({ page }) => {
  await open(page); await nexus(page).evaluate(el => { const v = el as View & { hass: { entities: Record<string, unknown> } }, demo = (window as unknown as { demo: { hass: typeof v.hass } }).demo.hass, s = demo.states, player = (id: string, state: string) => ({ ...s[id]!, entity_id: id, state, attributes: { ...s[id]?.attributes, device_class: 'speaker', group_members: [], volume_level: .3, supported_features: 1 | 4 | 16 | 32 | 16384 | 524288 } });
    demo.states = { ...s, 'media_player.salon_sonos': player('media_player.salon_sonos', 'playing'), 'media_player.cuisine': player('media_player.cuisine', 'off') };
    demo.entities = { ...demo.entities, 'media_player.salon_sonos': { entity_id: 'media_player.salon_sonos', platform: 'sonos' }, 'media_player.cuisine': { entity_id: 'media_player.cuisine', platform: 'cast' } }; v.hass = { ...demo }; });
  const draw = await pointed(page, 'Musique'), a = await at(page, 'Salon'), b = await at(page, 'Cuisine');
  await draw([a, [a[0] + 30, a[1] - 30], b]); await expect(compass(page).getByRole('status')).toHaveText('Aucune autre pièce ne peut reprendre cette musique.'); expect(await calls(page)).toEqual([]);
  await nexus(page).evaluate(el => { const v = el as View, demo = (window as unknown as { demo: { hass: { entities: Record<string, unknown> } } }).demo.hass; demo.entities = { ...demo.entities, 'media_player.cuisine': { entity_id: 'media_player.cuisine', platform: 'sonos' } }; v.hass = { ...demo } as never; });
  await draw([a, [a[0] + 30, a[1] - 30], b]); await expect(nexus(page).locator('.sreply')).toContainText('La musique continue : Cuisine.');
  expect((await calls(page)).map(c => [c[1], c[2].entity_id])).toEqual([['join', 'media_player.salon_sonos'], ['unjoin', 'media_player.salon_sonos']]);
});

test('what usually follows is one touch away, and comes back with the rest', async ({ page }) => {
  await open(page); const { x, y } = await middle(page), reply = nexus(page).locator('.sreply');
  // In the same breath each time: drawn without a graphics card, a picture can last longer than a long press.
  const tell = (all: [string, number, number][]) => sphere(page).evaluate((el, all) => { for (const [type, clientX, clientY] of all) el.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: 'touch', button: type === 'pointermove' ? -1 : 0, clientX, clientY })); }, all);
  await tell([['pointerdown', x, y], ['pointermove', x - 12, y - 62]]); await expect(word(page, 'Lumières')).toBeVisible(); await settled(page, '', word(page, 'Lumières').locator('.sign')); const w = await middle(page, word(page, 'Lumières').locator('.sign')); await tell([['pointermove', w.x, w.y]]);
  await expect(point(page, 'Salon')).toBeVisible(); await settled(page, 'Salon'); const [a, b] = await at(page, 'Salon'); await tell([['pointermove', a, b], ['pointerup', a, b]]); await expect(reply).toContainText('1 lumière éteinte');
  const next = reply.locator('.after button').first(); await expect(next).toHaveText(/^Fermer les? volets?$/); await next.click(); await expect(reply).toContainText('1 lumière éteinte · Volets fermés'); expect((await calls(page)).map(c => c[1])).toEqual(expect.arrayContaining(['turn_off', 'close_cover']));
  await reply.getByRole('button', { name: 'Annuler' }).click(); const back = (await calls(page)).at(-1)!; expect(back.slice(0, 2)).toEqual(['scene', 'apply']); expect(Object.keys(back[2].entities as object)).toEqual(expect.arrayContaining(['light.circuit_0', 'cover.salon']));
});
