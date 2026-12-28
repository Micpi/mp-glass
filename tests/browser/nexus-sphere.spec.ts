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
const scenesOut = async (page: Page) => { await sphere(page).click(); await word(page, 'Scènes').click(); };
const middle = async (page: Page, what = sphere(page)) => { const b = (await what.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; };
const shown = (page: Page, id: string) => nexus(page).locator('.stage-plan mp-spatial-viewer').evaluate((el, id) => (el as View).hass.states[id]!.state, id);

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`the scenes stand on an arc, one is seen before it runs and undone after, at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await open(page); await scenesOut(page);
    const signs = fan(page).getByRole('button'); await expect(signs).toHaveCount(5); await page.waitForTimeout(800);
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
    const to = async (what: ReturnType<typeof word>) => { const b = (await what.locator('.sign').boundingBox())!; await go(b.x + b.width / 2, b.y + b.height / 2); };
    const up = () => tell([['pointerup', last.x, last.y]]);
    const out = async () => { last = { x: x - 12, y: y - 62 }; await tell([['pointerdown', x, y], ['pointermove', last.x, last.y]]); await expect(word(page, 'Lumières')).toBeVisible(); await page.waitForTimeout(600); await to(word(page, 'Lumières')); await expect(place(page, 'Salon')).toBeVisible(); await page.waitForTimeout(600); };
    await out(); await to(place(page, 'Cuisine')); await up();
    await expect(nexus(page).locator('.sreply')).toContainText('Cuisine'); await expect(nexus(page).locator('.sreply')).toContainText('1 lumière éteinte');
    expect(await calls(page)).toEqual([['light', 'turn_off', { entity_id: 'light.circuit_1' }]]); await expect(compass(page)).toHaveCount(0);
    await nexus(page).locator('.sreply').getByRole('button', { name: 'Annuler' }).click(); await expect.poll(() => shown(page, 'light.circuit_1')).toBe('on');
    // Resting on a place and going down measures: the house shows it, and the order leaves with the finger alone.
    await out(); await to(place(page, 'Salon')); await expect(compass(page).locator('.beside')).toContainText('80 %'); const before = (await calls(page)).length;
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
      // Touch after touch: a word, a place, its bar; everything stays on the page and answers.
      await word(page, 'Volets').locator('.sign').tap(); await page.waitForTimeout(700);
      for (const el of await places(page).getByRole('button').all()) await el.locator('.sign').tap({ trial: true });
      for (const el of await compass(page).locator('.tools button').all()) await el.tap({ trial: true });
      const texts = await compass(page).evaluate(el => { const all = [...el.shadowRoot!.querySelector('.places')!.shadowRoot!.querySelectorAll('b,small'), ...el.shadowRoot!.querySelectorAll('.fill span,.fill b,.tools button')].map(e => { const q = document.createRange(); q.selectNodeContents(e); const r = q.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, n: e.textContent!.trim(), p: e.closest('button') }; }).filter(t => t.r > t.l);
        return { out: all.filter(t => t.l < 0 || t.r > innerWidth || t.t < 0 || t.b > innerHeight).map(t => t.n), met: all.flatMap((a, i) => all.slice(i + 1).filter(b => (!a.p || a.p !== b.p) && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 3).map(b => `${a.n} / ${b.n}`)) }; });
      expect(texts).toEqual({ out: [], met: [] });
      const asked = (await calls(page)).length; await place(page, 'Salon').locator('.sign').tap(); await compass(page).getByRole('button', { name: 'Ouvrir' }).tap(); await expect.poll(async () => (await calls(page)).slice(asked).map(c => c[1])).toContain('open_cover');
      await compass(page).getByRole('button', { name: 'Annuler' }).tap(); await expect.poll(async () => (await calls(page)).at(-1)!.slice(0, 2)).toEqual(['scene', 'apply']);
      // Touched again, the room opens on its own covers; the sphere folds everything back, step by step.
      await place(page, 'Salon').locator('.sign').tap(); await expect(place(page, 'Rideau')).toBeVisible();
      while (await compass(page).count()) { await sphere(page).tap(); await page.waitForTimeout(250); }
      // The ring of the lights can be taken again beside the sphere.
      await sphere(page).focus(); await page.keyboard.press('ArrowDown'); await expect(nexus(page).locator('.sdial')).toBeVisible();
      expect(await nexus(page).evaluate(el => { const o = el.shadowRoot!.querySelector('.sorb')!.getBoundingClientRect(); return el.shadowRoot!.elementFromPoint(o.x + o.width / 2 + Number(el.shadowRoot!.querySelector('.sdial .lit')!.getAttribute('r')), o.y + o.height / 2)?.getAttribute('class'); })).toBe('grab');
      await expect(nexus(page).locator('.sdial')).toHaveCount(0); const before = (await calls(page)).length;
      await sphere(page).tap(); await word(page, 'Scènes').tap(); await signs.nth(4).locator('.sign').tap(); await expect.poll(async () => (await calls(page)).slice(before).map(c => c[1])).toEqual(['turn_on']);
    });
  });
}
