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
const fan = (page: Page) => nexus(page).locator('mp-nexus-fan');
const middle = async (page: Page, what = sphere(page)) => { const b = (await what.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; };
const shown = (page: Page, id: string) => nexus(page).locator('.stage-plan mp-spatial-viewer').evaluate((el, id) => (el as View).hass.states[id]!.state, id);

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`the scenes stand on an arc, one is seen before it runs and undone after, at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await open(page); await sphere(page).click();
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

  test(`a long press speaks, a turn around the sphere sets the lights, at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await open(page); const { x, y, w } = await middle(page);
    await page.mouse.move(x, y); await page.mouse.down(); await expect(nexus(page).locator('.stalk')).toBeVisible(); await page.mouse.up();
    await page.waitForTimeout(200); await expect(nexus(page).locator('.stalk')).toBeVisible(); await expect(fan(page)).toHaveCount(0);
    await nexus(page).locator('.stalk').getByRole('button', { name: 'Fermer' }).click(); await expect(nexus(page).locator('.stalk')).toHaveCount(0);
    // Out by the top, then back to the left: down. Nothing leaves before the finger does.
    // The whole turn is told at once: drawn without a graphics card, a picture can last longer than a long press.
    const tell = (all: [string, number, number][]) => sphere(page).evaluate((el, all) => { for (const [type, clientX, clientY] of all) el.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: 'touch', button: type === 'pointermove' ? -1 : 0, clientX, clientY })); }, all);
    await tell([['pointerdown', x, y], ['pointermove', x, y - w * .4], ...Array.from({ length: 11 }, (_, i): [string, number, number] => { const a = (-90 - 8.1 * i) * Math.PI / 180; return ['pointermove', x + Math.cos(a) * w * .66, y + Math.sin(a) * w * .66]; })]);
    await expect(nexus(page).locator('.sreply.dial')).toContainText('30 %'); expect(await calls(page)).toEqual([]); await tell([['pointerup', x, y]]);
    await expect.poll(async () => (await calls(page)).map(([d, s, data]) => [d, s, data.entity_id, data.brightness_pct])).toEqual([['light', 'turn_on', ['light.circuit_0'], 40], ['light', 'turn_on', ['light.circuit_1'], 20]]);
    await expect(fan(page)).toHaveCount(0); await expect(nexus(page).locator('.sdial')).toHaveCount(0);
  });
}

test('inside a room the sphere still opens the scenes, and its turn sets that room alone', async ({ page }) => {
  await open(page); await nexus(page).locator('.stage-plan mp-spatial-viewer .room-marker[data-room="living"] > button').first().click(); await expect(nexus(page).locator('mp-nexus-room')).toBeVisible();
  await sphere(page).focus(); await page.keyboard.press('ArrowDown'); await expect(nexus(page).locator('.sreply.dial')).toContainText('Salon'); await expect.poll(async () => (await calls(page)).map(c => c[2].entity_id)).toEqual([['light.circuit_0']]);
  await sphere(page).click(); await expect(fan(page).getByRole('button', { name: 'Nuit' })).toBeVisible(); await expect(nexus(page).locator('mp-nexus-room')).toHaveCSS('opacity', '0');
  await page.keyboard.press('Escape'); await expect(nexus(page).locator('mp-nexus-room')).toHaveCSS('opacity', '1');
});

test('more scenes than the arc holds slide under the finger, without running any', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, [...FIVE, ...['Lecture', 'Apéritif', 'Départ'].map((name, i) => scene(`x${i}`, name, 'sofa', [lamp('light.circuit_0', true)]))]);
  await sphere(page).click(); await page.waitForTimeout(800); const last = fan(page).getByRole('button', { name: 'Départ' }); await expect(last).toHaveCSS('opacity', '0');
  const c = await middle(page, fan(page).getByRole('button', { name: 'Nuit' }));
  for (let i = 0; i < 3; i++) { await page.mouse.move(c.x + 60, c.y - 20); await page.mouse.down(); await page.mouse.move(c.x - 130, c.y - 20, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(450); }
  await expect(last).toHaveCSS('opacity', '1'); expect(await calls(page)).toEqual([]); await expect(fan(page)).toHaveCount(1);
});

test('in an empty house left alight, the sphere offers to put everything out', async ({ page }) => {
  await open(page, []); await nexus(page).evaluate(el => { const v = el as View, demo = (window as unknown as { demo: { hass: View['hass'] } }).demo.hass; demo.states = Object.fromEntries(Object.entries(demo.states).map(([id, s]) => [id, id.startsWith('person.') ? { ...s, state: 'not_home' } : s])); v.hass = { ...demo }; });
  await sphere(page).click(); await expect(fan(page)).toContainText('2 lumières restées allumées'); await fan(page).getByRole('button', { name: 'Tout éteindre' }).click();
  expect(await calls(page)).toEqual([['light', 'turn_off', { entity_id: ['light.circuit_0', 'light.circuit_1'] }]]);
  await expect(nexus(page).locator('.sreply')).toContainText('2 lumières éteintes');
});

test('the keyboard reaches the voice, the scenes and the lights', async ({ page }) => {
  await open(page); await sphere(page).focus(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  await expect(nexus(page).locator('.sreply.dial')).toContainText('50 %'); await expect.poll(async () => (await calls(page)).slice(-2).map(c => c[2].brightness_pct)).toEqual([67, 33]);
  await sphere(page).focus(); await page.keyboard.press('Enter'); await fan(page).getByRole('button', { name: 'Matin' }).focus(); await page.keyboard.press('ArrowRight'); await expect(fan(page).getByRole('button', { name: 'Cinéma' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(fan(page)).toHaveCount(0);
  await sphere(page).focus(); await page.keyboard.press('Enter'); await nexus(page).locator('.sscenes').getByRole('button', { name: 'Parler à Nexus' }).press('Enter'); await expect(nexus(page).locator('.stalk')).toBeVisible();
});

for (const [width, height] of [[390, 844], [320, 568], [844, 390], [820, 1180]] as const) {
  test.describe(`touched at ${width} × ${height}`, () => {
    test.use({ hasTouch: true, viewport: { width, height } });
    test('everything around the open sphere answers the finger', async ({ page }) => {
      await open(page); await sphere(page).tap(); const around = nexus(page).locator('.sscenes');
      await around.getByRole('button', { name: 'Parler à Nexus' }).tap(); await expect(nexus(page).locator('.stalk')).toBeVisible();
      await nexus(page).locator('.stalk').getByRole('button', { name: 'Fermer' }).tap(); await expect(nexus(page).locator('.stalk')).toHaveCount(0);
      await sphere(page).tap(); await around.getByRole('button', { name: 'Gérer les scènes' }).tap(); await expect(page.locator('mp-nexus-scenes').getByRole('dialog', { name: 'Scènes', exact: true })).toBeVisible();
      await page.keyboard.press('Escape'); await expect(page.locator('mp-nexus-scenes')).toHaveCount(0);
      // Each scene is reached at its sign, and the sphere folds them back.
      await sphere(page).tap(); await page.waitForTimeout(800); const signs = fan(page).getByRole('button');
      for (let i = 0; i < 5; i++) await signs.nth(i).locator('.sign').tap({ trial: true });
      await sphere(page).tap(); await expect(fan(page)).toHaveCount(0);
      // The ring of the lights can be taken again beside the sphere.
      await sphere(page).focus(); await page.keyboard.press('ArrowDown'); await expect(nexus(page).locator('.sdial')).toBeVisible();
      expect(await nexus(page).evaluate(el => { const o = el.shadowRoot!.querySelector('.sorb')!.getBoundingClientRect(); return el.shadowRoot!.elementFromPoint(o.x + o.width / 2 + Number(el.shadowRoot!.querySelector('.sdial .lit')!.getAttribute('r')), o.y + o.height / 2)?.getAttribute('class'); })).toBe('grab');
      await expect(nexus(page).locator('.sdial')).toHaveCount(0); const before = (await calls(page)).length;
      await sphere(page).tap(); await signs.nth(4).locator('.sign').tap(); await expect.poll(async () => (await calls(page)).slice(before).map(c => c[1])).toEqual(['turn_on']);
    });
  });
}
