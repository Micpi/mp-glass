import { test, expect as base, type Page } from '@playwright/test';

// The hologram is drawn without a graphics card here: on a busy computer its first image alone can take seven seconds.
const expect = base.configure({ timeout: 15_000 });
test.describe.configure({ timeout: 90_000 });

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
  // The house has the whole page: no bar of tabs, no panel, nothing to scroll.
  await expect(nexus(page).locator('.shome')).toBeVisible();
  await expect(nexus(page).locator('.dhead, .panel, .tabbar')).toHaveCount(0);

  await page.goto('/plus?spatial&v2');
  await nexus(page).getByRole('button', { name: /^Personnaliser/ }).click();
  await nexus(page).getByRole('switch', { name: 'Maison en hologramme' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mp-nexus.appearance') ?? '{}').planStyle)).toBeUndefined();
});

for (const [width, height] of [[3440, 1300], [1440, 900], [820, 1180], [390, 844]] as const) {
  test(`the house takes the whole page at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height });
    await choose(page);
    await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible({ timeout: 15_000 });
    const { mask, glass, stage } = await viewer(page).locator('.mist').evaluate(el => {
      const box = (e: Element) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, height: r.height }; };
      return { mask: getComputedStyle(el).maskImage, glass: box(el), stage: box(el.parentElement!) };
    });
    const rooms = await viewer(page).evaluate(el => { const at = Array.from(el.shadowRoot!.querySelectorAll<HTMLElement>('.labels [data-room]')).filter(e => e.style.visibility !== 'hidden').map(e => e.getBoundingClientRect()); return { left: Math.min(...at.map(r => r.left)), right: Math.max(...at.map(r => r.right)), top: Math.min(...at.map(r => r.top)), bottom: Math.max(...at.map(r => r.bottom)) }; });
    // An invalid mask is dropped by the browser and would leave a rectangle on the photo.
    expect(mask).toContain('radial-gradient(closest-side');
    expect(glass.height).toBeGreaterThan(200);
    expect([stage.left, stage.right, stage.height]).toEqual([0, width, height]);
    // The house is large, and stands between the clock and the buttons.
    expect(rooms.right - rooms.left).toBeGreaterThan(Math.min(width, height * 1.4) * .45);
    const bar = (await nexus(page).locator('.sbar').boundingBox())!;
    expect(bar.y + bar.height).toBeLessThanOrEqual(height); expect(rooms.bottom).toBeLessThan(bar.y); expect(rooms.top).toBeGreaterThan(60);
    for (const button of await nexus(page).locator('.sbar button, .stools button').all()) { const b = (await button.boundingBox())!; expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(width); expect(b.height).toBeGreaterThanOrEqual(44); }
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

type Call = { domain: string; service: string; data: Record<string, unknown> };
/** Two dimmable lamps in the kitchen, one brighter than the other, and every light command noted down. */
const twoLamps = (page: Page, refuse = false) => nexus(page).evaluate((element, refuse) => {
  type State = { entity_id: string; state: string; attributes: Record<string, unknown> };
  const view = element as HTMLElement & { hass: { states: Record<string, State>; callService: (d: string, s: string, data: Record<string, unknown>) => Promise<void> } };
  const calls: Call[] = []; (window as unknown as { lamps: Call[] }).lamps = calls;
  const lamp = (id: string, name: string, brightness: number) => ({ entity_id: id, state: 'on', attributes: { friendly_name: name, supported_color_modes: ['brightness'], color_mode: 'brightness', brightness } });
  view.hass = { ...view.hass, states: { ...view.hass.states, 'light.circuit_1': lamp('light.circuit_1', 'Plafonnier', 204), 'light.circuit_2': lamp('light.circuit_2', 'Plan de travail', 102) },
    callService: async (domain, service, data) => {
      calls.push({ domain, service, data });
      if (refuse) throw new Error('refused');
      const states = { ...view.hass.states };
      for (const id of [data.entity_id].flat() as string[]) states[id] = { ...states[id]!, state: service === 'media_pause' ? 'paused' : service === 'turn_on' ? 'on' : 'off', attributes: { ...states[id]!.attributes, ...(data.brightness_pct ? { brightness: Math.round(Number(data.brightness_pct) * 2.55) } : {}) } };
      view.hass = { ...view.hass, states };
    } };
}, refuse);
const sent = (page: Page) => page.evaluate(() => (window as unknown as { lamps: Call[] }).lamps);
const openLamps = async (page: Page) => {
  await viewer(page).locator('.room-marker[data-room="kitchen"] .ambient-peek').evaluate(el => (el as HTMLElement).click());
  const popup = viewer(page).getByRole('dialog', { name: 'Informations de Lumières', exact: true });
  await expect(popup).toBeVisible();
  return popup;
};

for (const [width, height] of [[1440, 900], [820, 1180], [390, 844]] as const) {
  test(`each lamp of a room has its own brightness, and the room moves them together, at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await choose(page);
    await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
    await twoLamps(page);
    const popup = await openLamps(page);
    const ceiling = popup.getByRole('slider', { name: 'Luminosité Plafonnier' }), counter = popup.getByRole('slider', { name: 'Luminosité Plan de travail' }), room = popup.getByRole('slider', { name: 'Luminosité Cuisine' });
    await expect(ceiling).toHaveValue('80'); await expect(counter).toHaveValue('40'); await expect(room).toHaveValue('80');
    await counter.fill('20');
    await expect.poll(() => sent(page)).toEqual([{ domain: 'light', service: 'turn_on', data: { brightness_pct: 20, entity_id: 'light.circuit_2' } }]);
    await expect(ceiling).toHaveValue('80');
    await room.fill('40');
    await expect.poll(async () => (await sent(page)).slice(1)).toEqual([
      { domain: 'light', service: 'turn_on', data: { brightness_pct: 40, entity_id: 'light.circuit_1' } },
      { domain: 'light', service: 'turn_on', data: { brightness_pct: 10, entity_id: 'light.circuit_2' } },
    ]);
    await expect(ceiling).toHaveValue('40'); await expect(counter).toHaveValue('10');
    await room.fill('0');
    await expect.poll(async () => (await sent(page)).at(-1)).toEqual({ domain: 'light', service: 'turn_off', data: { entity_id: ['light.circuit_1', 'light.circuit_2'] } });
    await expect(popup.getByRole('switch', { name: 'Allumer Plafonnier' })).toHaveAttribute('aria-checked', 'false');
    await popup.getByRole('switch', { name: 'Allumer Plafonnier' }).click();
    await expect.poll(async () => (await sent(page)).at(-1)).toMatchObject({ service: 'turn_on', data: { entity_id: 'light.circuit_1' } });
    expect(await popup.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  });
}

test('a refused brightness goes back to the real one', async ({ page }) => {
  await page.goto('/?spatial&v2');
  await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
  await twoLamps(page, true);
  const popup = await openLamps(page), ceiling = popup.getByRole('slider', { name: 'Luminosité Plafonnier' });
  await ceiling.fill('30');
  await expect.poll(async () => (await sent(page)).length).toBe(1);
  await expect(ceiling).toHaveValue('80');
});

test('the climate of the hologram names the heat and the cool air at work, the usual plan does not', async ({ page }) => {
  await page.goto('/?spatial&v2');
  const climate = () => nexus(page).locator('.layers').getByRole('button', { name: 'Climat' });
  await climate().click();
  await expect(viewer(page).locator('.legend')).toContainText('18–21');
  await expect(viewer(page).locator('.legend .ring')).toHaveCount(0);
  await choose(page);
  await page.reload();
  await nexus(page).locator('.sbar').getByRole('button', { name: 'Climat' }).click();
  await expect(viewer(page).locator('.legend .ring')).toHaveCount(2);
  await expect(viewer(page).locator('.legend')).toContainText('Chauffage');
  await expect(viewer(page).locator('.legend')).toContainText('Climatisation');
});

for (const [width, height] of [[1647, 847], [390, 844]] as const) {
  test(`everything stays one touch away from the house at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await choose(page); await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
    const menu = nexus(page).getByRole('button', { name: 'Menu', exact: true });
    await menu.click();
    const links = nexus(page).locator('.smenu').getByRole('navigation').getByRole('link');
    await expect(links).toHaveText(['Lumières', 'Pièces', 'Multimédia', 'Plus']);
    await nexus(page).locator('.smenu').getByRole('button', { name: 'En ce moment' }).click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(nexus(page).locator('.panel .title')).toHaveText('En ce moment');
    await nexus(page).locator('.panel').getByRole('button', { name: 'Fermer' }).click();
    await expect(nexus(page).locator('.panel')).toHaveCount(0);
    // A room touched is entered; its whole list of equipment is one touch further, and Escape goes back out.
    await viewer(page).locator('.room-marker[data-room="living"] > button').first().click();
    const inside = nexus(page).locator('mp-nexus-room');
    await expect(inside.getByRole('heading', { name: 'Salon' })).toBeVisible();
    await expect(nexus(page).locator('.panel')).toHaveCount(0);
    await nexus(page).locator('.stools').getByRole('button', { name: 'Tous les équipements' }).click();
    await expect(nexus(page).locator('.panel .title')).toHaveText('Salon');
    await nexus(page).locator('.panel').getByRole('button', { name: 'Fermer' }).click();
    await expect(nexus(page).locator('.panel')).toHaveCount(0); await expect(inside).toHaveCount(1);
    await page.keyboard.press('Escape'); await expect(inside).toHaveCount(0);
    await nexus(page).getByRole('button', { name: 'Vue de dessus', exact: true }).click();
    await nexus(page).getByRole('button', { name: 'Recentrer', exact: true }).click();
    // The sphere fans out the scenes and the voice, and folds them back.
    const sphere = nexus(page).getByRole('button', { name: 'Nexus : parler ou régler la maison' });
    await sphere.click(); await expect(nexus(page).locator('.sscenes').getByRole('button', { name: 'Parler à Nexus' })).toBeVisible();
    await sphere.click(); await expect(nexus(page).locator('.sscenes')).toHaveCount(0);
    await nexus(page).getByRole('button', { name: /^Alertes/ }).click(); await expect(nexus(page).locator('.modal')).toBeVisible();
  });
}

test('the photo is lit for the hour, the sun stands on its way, and shines in once north is known', async ({ page }) => {
  const errors: string[] = []; page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.clock.setSystemTime(new Date('2026-06-20T11:00:00Z')); await choose(page); await page.goto('/?spatial&v2');
  await expect(nexus(page).locator('mp-nexus-daylight canvas.on')).toBeVisible({ timeout: 15_000 });
  await expect(nexus(page).locator('.ssun')).toBeVisible(); await expect(nexus(page).locator('mp-nexus-course')).toHaveCount(1);
  await page.goto('/plus?spatial&v2'); await nexus(page).getByRole('button', { name: /^Personnaliser/ }).click();
  await nexus(page).getByRole('group', { name: 'Nord du plan' }).getByRole('button', { name: 'En bas' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mp-nexus.appearance') ?? '{}').planNorth)).toBe(180);
  expect(errors).toEqual([]);
});

test('the covers of a room move together or one by one, and the house turns to a room then back', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 1600, height: 900 }); await choose(page); await page.goto('/?spatial&v2');
  await expect(viewer(page).locator('[data-room="living"]')).toBeVisible(); await twoLamps(page);
  type Scene = { controls: { getAzimuthalAngle: () => number; getPolarAngle: () => number }; tween: number; glideFrame: number };
  const scene = () => viewer(page).evaluate(el => { const s = (el as unknown as { scene: Scene }).scene; return { turn: s.controls.getAzimuthalAngle(), tilt: s.controls.getPolarAngle(), busy: !!s.tween || !!s.glideFrame }; });
  await expect.poll(async () => (await scene()).busy).toBe(false); const before = await scene();
  await viewer(page).locator('.room-marker[data-room="living"] > button').first().click();
  const inside = nexus(page).locator('mp-nexus-room'), covers = inside.getByRole('slider', { name: 'Ouverture des volets' });
  await inside.getByRole('button', { name: 'Volets', exact: true }).click();
  await expect(covers).toBeVisible(); await expect.poll(async () => (await scene()).busy).toBe(false);
  const within = await scene(); expect(Math.abs(within.turn - before.turn)).toBeGreaterThan(.02); expect(within.tilt).toBeCloseTo(.88, 1);
  await covers.press('ArrowRight');
  await expect.poll(async () => (await sent(page)).at(-1)).toMatchObject({ domain: 'cover', service: 'set_cover_position' });
  const both = (await sent(page)).at(-1)!.data.entity_id as string[]; expect(both).toHaveLength(2);
  await inside.getByRole('button', { name: 'Volets', exact: true }).click();
  await inside.locator('.aims').getByRole('button').nth(1).click(); await expect(covers).toHaveCount(0); await inside.getByRole('slider').press('ArrowLeft');
  await expect.poll(async () => typeof (await sent(page)).at(-1)!.data.entity_id).toBe('string');
  await page.keyboard.press('Escape'); await expect(inside).toHaveCount(0);
  await expect.poll(async () => { const now = await scene(); return !now.busy && Math.abs(now.turn - before.turn) + Math.abs(now.tilt - before.tilt); }).toBeLessThan(.01);
  expect(errors).toEqual([]);
});

test('the television shows what it plays and moves only while its room is looked at', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 1600, height: 900 }); await choose(page); await page.goto('/?spatial&v2');
  await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
  type Scene = { flowFrame: number; mediaParts: Map<string, { kind: string; picture?: object; screen: { map?: object } }> };
  const tv = () => viewer(page).evaluate(el => { const s = (el as unknown as { scene: Scene }).scene, p = [...s.mediaParts.values()].find(m => m.kind === 'tv')!; return { picture: !!p.picture, shown: !!p.screen.map, moving: !!s.flowFrame }; });
  const play = (state: string, art?: string) => nexus(page).evaluate((el, { state, art }) => { const v = el as unknown as { hass: { states: Record<string, { state: string; attributes: object }> } }, st = { ...v.hass.states }, id = 'media_player.salon_tv'; for (const k in st) if (k.startsWith('climate.')) st[k] = { ...st[k]!, state: 'off', attributes: { ...st[k]!.attributes, hvac_action: 'off' } }; st[id] = { ...st[id]!, state, attributes: { ...st[id]!.attributes, entity_picture: art } }; v.hass = { ...v.hass, states: st }; }, { state, art });
  await play('playing', 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="36"><rect width="64" height="36" fill="#c03020"/></svg>'));
  await expect.poll(tv).toEqual({ picture: true, shown: true, moving: false });
  await viewer(page).locator('.room-marker[data-room="living"] > button').first().click();
  await expect.poll(tv).toEqual({ picture: true, shown: true, moving: true });
  // The names of the other rooms are put away.
  await expect(viewer(page).locator('.room-marker[data-room="kitchen"]')).toHaveCSS('opacity', '0');
  await play('playing'); await expect.poll(tv).toEqual({ picture: false, shown: true, moving: true });
  await play('off'); await expect.poll(tv).toEqual({ picture: false, shown: false, moving: false });
  expect(errors).toEqual([]);
});

test('a lamp that lights runs out to the walls, and a room already lit is shown at once', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 }); await choose(page); await page.goto('/?spatial&v2');
  await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
  type Light = { strength: number; lamps: { level: number; spread: number }[] };
  const light = () => viewer(page).evaluate(el => (el as unknown as { scene: { rooms: Map<string, { light?: Light }> } }).scene.rooms.get('living')?.light);
  const turn = (state: string) => nexus(page).evaluate((el, state) => { const view = el as unknown as { hass: { states: Record<string, { attributes: object }> } }, id = 'light.circuit_0'; view.hass = { ...view.hass, states: { ...view.hass.states, [id]: { ...view.hass.states[id]!, state, attributes: { ...view.hass.states[id]!.attributes, brightness: 200 } } } } as never; }, state);
  await expect.poll(async () => (await light())?.lamps.length).toBe(1); expect((await light())!.lamps[0]!.spread).toBe(1);
  await turn('off'); await expect.poll(async () => (await light())!.lamps[0]!.level).toBe(0); expect((await light())!.strength).toBe(0);
  // The light is caught on its way, then it fills the room.
  const seen = await viewer(page).evaluate(async (el, id) => {
    const scene = (el as unknown as { scene: { rooms: Map<string, { light?: Light }> } }).scene, view = document.querySelector('mp-nexus-view-v2') as unknown as { hass: { states: Record<string, object> } }, spreads: number[] = [];
    view.hass = { ...view.hass, states: { ...view.hass.states, [id]: { ...view.hass.states[id], state: 'on' } } };
    for (let i = 0; i < 400 && spreads.at(-1) !== 1 || spreads.length < 3; i++) { await new Promise(requestAnimationFrame); const s = scene.rooms.get('living')!.light!.lamps[0]!; if (s.level > 0) spreads.push(s.spread); }
    return spreads;
  }, 'light.circuit_0');
  expect(seen[0]).toBeLessThan(.5); expect(seen.at(-1)).toBe(1); expect([...seen].sort((a, b) => a - b)).toEqual(seen);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await turn('off'); await expect.poll(async () => (await light())!.strength).toBe(0); await turn('on');
  await expect.poll(async () => (await light())!.strength).toBeGreaterThan(0); expect((await light())!.lamps[0]!.spread).toBe(1);
});

for (const [width, height] of [[1600, 900], [390, 844], [844, 390]] as const) {
  test(`the remote of the television is laid over its room and gives it back at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await choose(page); await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible(); await twoLamps(page);
    await viewer(page).locator('.room-marker[data-room="living"] > button').first().evaluate(el => (el as HTMLElement).click());
    const inside = nexus(page).locator('mp-nexus-room'), remote = nexus(page).getByRole('dialog', { name: 'Télécommande' }), press = (name: string) => inside.getByRole('button', { name, exact: true }).click();
    await press('Médias'); await press('Médias'); if (await inside.locator('.aims').count()) await inside.locator('.aims').getByRole('button', { name: 'Téléviseur' }).click();
    await press('Télécommande'); await expect(remote.locator('.remote-body')).toBeVisible(); await expect(remote.getByRole('button', { name: 'Fermer' })).toBeFocused();
    await remote.getByRole('button', { name: 'Accueil' }).click(); await expect.poll(async () => (await sent(page)).at(-1)?.domain).toBe('remote');
    if (height < 500) expect(await remote.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    await page.keyboard.press('Escape'); await expect(remote).toHaveCount(0); await expect(inside.getByRole('heading', { name: 'Salon' })).toBeVisible();
    // It does not follow into another room, nor wait there for the way back.
    await press('Télécommande'); await expect(remote).toHaveCount(1); await remote.getByRole('button', { name: 'Fermer' }).click(); await expect(remote).toHaveCount(0);
    await page.keyboard.press('Escape'); await expect(inside).toHaveCount(0); expect(errors).toEqual([]);
  });
}

test('the things of a room answer to touch only once asked for, and take the bar', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 }); await choose(page); await page.goto('/?spatial&v2');
  await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
  await viewer(page).locator('.room-marker[data-room="living"] > button').first().evaluate(el => (el as HTMLElement).click());
  const inside = nexus(page).locator('mp-nexus-room'); await expect(inside.getByRole('heading', { name: 'Salon' })).toBeVisible(); await expect(inside.locator('.thing')).toHaveCount(0);
  await page.goto('/plus?spatial&v2'); await nexus(page).getByRole('button', { name: /^Personnaliser/ }).click();
  const choice = nexus(page).getByRole('switch', { name: 'Régler en touchant la pièce' }), kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('mp-nexus.appearance')!).roomTouch);
  await expect(choice).toHaveAttribute('aria-checked', 'false'); await choice.click(); await expect(choice).toHaveAttribute('aria-checked', 'true'); expect(await kept()).toBe(true);
  await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram', roomTouch: true }))); await page.goto('/?spatial&v2');
  await expect(viewer(page).locator('[data-room="living"]')).toBeVisible(); await twoLamps(page);
  await viewer(page).locator('.room-marker[data-room="living"] > button').first().evaluate(el => (el as HTMLElement).click());
  await expect(inside.locator('.thing')).not.toHaveCount(0); await page.waitForTimeout(1500);
  // Each stands over the drawing, above the settings.
  const under = (await inside.locator('.under').boundingBox())!;
  for (const thing of await inside.locator('.thing:visible').all()) { const box = (await thing.boundingBox())!; expect(box.x).toBeGreaterThan(300); expect(box.x + box.width).toBeLessThan(1140); expect(box.y + box.height / 2).toBeLessThan(under.y); }
  await inside.getByRole('button', { name: 'Régler Téléviseur' }).click();
  await expect(inside.getByRole('button', { name: 'Médias', exact: true })).toHaveAttribute('aria-pressed', 'true'); await expect(inside.locator('.fill')).toContainText('Le Grand Bleu'); await expect(inside.getByRole('button', { name: 'Télécommande' })).toBeVisible();
  await inside.locator('.thing[data-id^="cover."]').first().click(); await inside.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await expect.poll(async () => (await sent(page)).map(c => [c.service, typeof c.data.entity_id])).toEqual([['open_cover', 'string']]); expect(errors).toEqual([]);
});

for (const [width, height] of [[1600, 900], [390, 844]] as const) {
  test(`covers and music are commanded from the room, and Nexus Music opens on it at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await choose(page); await page.goto('/?spatial&v2&music=ready');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible(); await twoLamps(page);
    await viewer(page).locator('.room-marker[data-room="living"] > button').first().evaluate(el => (el as HTMLElement).click());
    const inside = nexus(page).locator('mp-nexus-room'), last = async () => { const c = (await sent(page)).at(-1); return c && [c.domain, c.service, c.data]; }, both = { entity_id: ['cover.salon', 'cover.salon_rideau'] };
    const press = (name: string) => inside.getByRole('button', { name, exact: true }).click();
    // At rest one bar and no command; the word touched again unfolds them.
    await expect(inside.locator('.fill')).toHaveCount(1); await expect(inside.locator('.tools')).toHaveCount(0);
    await press('Volets'); await press('Volets');
    await press('Ouvrir'); await expect.poll(last).toEqual(['cover', 'open_cover', both]);
    await press('Arrêter'); await expect.poll(last).toEqual(['cover', 'stop_cover', both]);
    await press('Fermer'); await expect.poll(last).toEqual(['cover', 'close_cover', both]);
    await press('Médias'); await expect(inside.locator('.fill')).toContainText('Nuits d’été');
    await press('Pause'); await expect.poll(last).toEqual(['media_player', 'media_pause', { entity_id: 'media_player.salon_sonos' }]);
    // Paused, it keeps the card although the television still plays.
    await expect(inside.getByRole('button', { name: 'Lecture', exact: true })).toBeVisible(); await expect(inside.locator('.fill')).toContainText('Nuits d’été');
    await press('Spotify'); await press('Radio France'); await expect.poll(last).toEqual(['media_player', 'select_source', { entity_id: 'media_player.salon_sonos', source: 'Radio France' }]);
    await press('Nexus Music');
    const music = nexus(page).getByRole('dialog', { name: 'Nexus Music' });
    await expect(music.locator('.track')).toContainText('Nuits d’été'); await expect(music.locator('.front')).toHaveCount(4); await expect(music.locator('.front').first().locator('.li')).toHaveCount(8);
    // The covers come first, the services last.
    await expect(music.locator('.svc-rows')).toHaveCount(1);
    const tops = await music.locator('.front, .svc-rows').evaluateAll(list => list.map(el => el.getBoundingClientRect().top)); expect(tops).toHaveLength(5); expect([...tops].sort((a, b) => a - b)).toEqual(tops);
    await music.locator('.front', { hasText: 'Slow Tide' }).locator('.library-open').nth(1).click(); await expect.poll(() => page.evaluate(() => (window as unknown as { demo: { calls: object[] } }).demo.calls.at(-1))).toMatchObject({ music: 'play_now', data: { media: 'library://album/1' } });
    await music.getByRole('region', { name: 'Albums' }).getByRole('button', { name: 'Voir tout' }).click(); await expect(music.locator('.lib.grid .li')).toHaveCount(8);
    await music.getByRole('tab', { name: 'Pièces et groupes' }).click(); await expect(music.locator('.shelf-head')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Closing comes back to the same room.
    await page.keyboard.press('Escape'); await expect(music).toHaveCount(0); await expect(inside.getByRole('heading', { name: 'Salon' })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

for (const [width, height] of [[1600, 900], [820, 1180], [390, 844]] as const) {
  test(`one walks from room to room without going back out at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await choose(page); await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
    await viewer(page).locator('.room-marker[data-room="living"] > button').first().evaluate(el => (el as HTMLElement).click());
    const inside = nexus(page).locator('mp-nexus-room'), title = inside.locator('h2'), before = await sent(page);
    await expect(title).toHaveText('Salon');
    await inside.getByRole('button', { name: 'Pièce suivante : Cuisine' }).click(); await expect(title).toHaveText('Cuisine');
    await expect.poll(() => viewer(page).evaluate(el => (el as unknown as { scene: { framed: string } }).scene.framed)).toBe('kitchen');
    await inside.getByRole('button', { name: 'Pièce précédente : Salon' }).click(); await expect(title).toHaveText('Salon');
    // The tour comes back to where it started.
    const names = new Set<string>(); for (let i = 0; i < 12; i++) { names.add((await title.textContent())!); await inside.getByRole('button', { name: /^Pièce suivante/ }).click(); if (await title.textContent() === 'Salon') break; }
    expect(names.size).toBeGreaterThan(2); await expect(title).toHaveText('Salon');
    if (width < 1000) {
      // A brisk finger over the house goes on; a slow one only turns it; an up and down one does nothing.
      const cdp = await page.context().newCDPSession(page), finger = async (dx: number, dy: number, pause: number) => {
        await page.waitForTimeout(1200); const x = width * .55, y = height * .35;
        // Sent without waiting for the page to draw, as a real finger does.
        const all = [cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })];
        for (let i = 1; i <= 5; i++) { all.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 5, y: y + dy * i / 5 }] })); if (pause) await page.waitForTimeout(pause); }
        await Promise.all([...all, cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })]);
      };
      await finger(-120, 0, 160); await page.waitForTimeout(300); await expect(title).toHaveText('Salon');
      await finger(-20, 120, 0); await page.waitForTimeout(300); await expect(title).toHaveText('Salon');
      await finger(-120, 0, 0); await expect(title).toHaveText('Cuisine');
      await finger(120, 0, 0); await expect(title).toHaveText('Salon');
    }
    if (width < 600) {
      const box = (await title.boundingBox())!, y = box.y + box.height / 2; await page.waitForTimeout(700);
      await page.mouse.move(width * .6, y); await page.mouse.down(); await page.mouse.move(width * .6 - 90, y + 4, { steps: 6 }); await page.mouse.up(); await expect(title).toHaveText('Cuisine');
      await expect(inside.locator('.fill')).toHaveCount(1);
    }
    expect(await sent(page)).toEqual(before); expect(errors).toEqual([]);
  });
}

test('the sphere turns purple while music plays, whatever its cover, and rests when nothing does', async ({ page }) => {
  await choose(page); await page.goto('/?spatial&v2'); await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
  const orb = () => nexus(page).locator('mp-nexus-orb').evaluate(el => { const o = el as unknown as { mood: string; now: { hue: number } }; return [o.mood, Math.round(o.now.hue / 10) * 10]; });
  const play = (state: string, fill = '') => nexus(page).evaluate((el, { state, fill }) => { const v = el as unknown as { hass: { states: Record<string, { state: string; attributes: object }> } }, st = { ...v.hass.states }; for (const id in st) if (id.startsWith('media_player.')) st[id] = { ...st[id]!, state, attributes: { ...st[id]!.attributes, entity_picture: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="${fill}"/></svg>`) } }; v.hass = { ...v.hass, states: st }; }, { state, fill });
  await play('playing', '#00ff00'); await expect.poll(orb).toEqual(['music', 270]);
  await play('off'); await expect.poll(async () => (await orb())[0]).not.toBe('music'); await expect.poll(async () => Number((await orb())[1])).toBeGreaterThan(190);
});

for (const [width, height] of [[390, 844], [320, 568]] as const) {
  test(`the buttons around the sphere turn on their ring at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await choose(page); await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
    const bar = nexus(page).locator('.sbar'), button = (name: string) => bar.getByRole('button', { name, exact: true }), past = button('Revoir les dernières 24 h'), rest = () => page.waitForTimeout(900);
    // Media stands on the ring, no longer in the menu; the history waits behind the edge.
    await rest(); await expect(past).toHaveCSS('opacity', '0'); await button('Musique').click(); await expect(button('Musique')).toHaveAttribute('aria-pressed', 'true'); await expect(nexus(page).locator('mp-nexus-compass')).toHaveCount(1);
    const box = (await bar.boundingBox())!, y = box.y + box.height - 30;
    const slide = async (from: number, by: number) => { await page.mouse.move(from, y); await page.mouse.down(); await page.mouse.move(from + by, y, { steps: 8 }); await page.waitForTimeout(120); await page.mouse.up(); await rest(); };
    // Slid from a button, it turns by one step and chooses nothing.
    await slide(width * .75, -50); await expect(past).toHaveCSS('opacity', '1'); await expect(button('Lumières')).toHaveCSS('opacity', '0'); await expect(button('Musique')).toHaveAttribute('aria-pressed', 'true');
    // The word again puts its setting away.
    await button('Musique').click(); await expect(nexus(page).locator('mp-nexus-compass')).toHaveCount(0);
    // Slid from the sphere, it turns back without opening the scenes, which a touch still opens.
    await slide(width / 2, 60); await expect(past).toHaveCSS('opacity', '0'); await expect(nexus(page).locator('.sscenes')).toHaveCount(0);
    await button('Nexus : parler ou régler la maison').click(); await expect(nexus(page).locator('.sscenes')).toHaveCount(1); await page.keyboard.press('Escape'); await expect(nexus(page).locator('.sscenes')).toHaveCount(0);
    // The keyboard brings what it reaches into sight.
    await button('Lumières').focus(); await page.keyboard.press('ArrowLeft'); await expect(past).toBeFocused(); await expect(past).toHaveCSS('opacity', '1');
    await rest(); const at = (await past.boundingBox())!; expect(at.x).toBeGreaterThanOrEqual(0); expect(at.x + at.width).toBeLessThanOrEqual(width);
    await nexus(page).getByRole('button', { name: 'Menu', exact: true }).click(); await expect(nexus(page).locator('.smenu').getByRole('button', { name: 'Médias', exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(errors).toEqual([]);
  });
}

for (const [width, height] of [[390, 844], [320, 568], [1440, 900]] as const) {
  test(`the bar of a room unfolds into its devices and commands, and folds back, at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await choose(page); await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible(); await twoLamps(page);
    // One lamp knows its whites, the other has colours alone.
    await nexus(page).evaluate(el => { const v = el as unknown as { hass: { states: Record<string, { attributes: object }> } }, st = { ...v.hass.states }; st['light.circuit_1'] = { ...st['light.circuit_1']!, attributes: { ...st['light.circuit_1']!.attributes, supported_color_modes: ['color_temp'], min_color_temp_kelvin: 2200, max_color_temp_kelvin: 5000 } }; st['light.circuit_2'] = { ...st['light.circuit_2']!, attributes: { ...st['light.circuit_2']!.attributes, supported_color_modes: ['rgb'] } }; v.hass = { ...v.hass, states: st }; });
    await viewer(page).locator('.room-marker[data-room="kitchen"] > button').first().evaluate(el => (el as HTMLElement).click());
    const inside = nexus(page).locator('mp-nexus-room'), last = async () => { const c = (await sent(page)).at(-1); return c && [c.domain, c.service, c.data]; }, press = (name: string) => inside.getByRole('button', { name, exact: true }).click();
    const word = inside.getByRole('button', { name: 'Lumière', exact: true });
    await expect(word).toHaveAttribute('aria-expanded', 'false'); await expect(inside.locator('.aims, .tools')).toHaveCount(0);
    await press('Lumière'); await expect(word).toHaveAttribute('aria-expanded', 'true');
    await press('Froid'); await expect.poll(async () => (await sent(page)).map(c => c.data)).toEqual([{ entity_id: 'light.circuit_1', color_temp_kelvin: 5000 }, { entity_id: 'light.circuit_2', rgb_color: [214, 232, 255] }]);
    await inside.locator('.aims').getByRole('button').nth(2).click(); await press('Éteindre'); await expect.poll(last).toEqual(['light', 'turn_off', { entity_id: 'light.circuit_2' }]);
    // The room keeps its size from word to word, and its commands stay clear of the sphere.
    const top = async () => Math.round((await inside.locator('.under').boundingBox())!.y), before = await top();
    await press('Climat'); await press('Chauffer'); await expect.poll(last).toEqual(['climate', 'set_hvac_mode', { entity_id: 'climate.cuisine', hvac_mode: 'heat' }]);
    await press('Ventilation'); await press('Forte'); await expect.poll(last).toEqual(['climate', 'set_fan_mode', { entity_id: 'climate.cuisine', fan_mode: 'high' }]); await press('Retour');
    if (width > 360) expect(Math.abs(await top() - before)).toBeLessThanOrEqual(1);
    const under = (await inside.locator('.under').boundingBox())!, orb = (await nexus(page).locator('.sorb').boundingBox())!; expect(under.y + under.height).toBeLessThanOrEqual(orb.y + 2);
    await press('Climat'); await expect(inside.locator('.aims, .tools')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Another room starts folded.
    await press('Climat'); await inside.getByRole('button', { name: /^Pièce suivante/ }).click(); await expect(inside.locator('.tools')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

for (const [width, height] of [[1900, 913], [1280, 720], [820, 1180], [390, 844], [844, 390]] as const) {
  test(`a room is set from inside at ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await choose(page); await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
    await twoLamps(page);
    await viewer(page).locator('.room-marker[data-room="kitchen"] > button').first().evaluate(el => (el as HTMLElement).click());
    const inside = nexus(page).locator('mp-nexus-room'), light = inside.getByRole('slider', { name: 'Lumière de la pièce' });
    await expect(inside.getByRole('heading', { name: 'Cuisine' })).toBeVisible();
    await expect(light).toHaveAttribute('aria-valuenow', '80');
    // Everything stays on the page, clear of the buttons on the right.
    await page.waitForTimeout(1200);
    const tools = (await nexus(page).locator('.stool').first().boundingBox())!;
    for (const fill of await inside.locator('.fill').all()) { const box = (await fill.boundingBox())!; expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(height > width ? width : tools.x); expect(box.height).toBeGreaterThanOrEqual(44); }
    // Slid halfway to the left: sent once, on release, the lamps keeping their differences.
    const bar = (await light.boundingBox())!, y = bar.y + bar.height / 2;
    await page.mouse.move(bar.x + bar.width * .8, y); await page.mouse.down(); await page.mouse.move(bar.x + bar.width * .6, y, { steps: 4 }); await page.mouse.move(bar.x + bar.width * .4, y, { steps: 4 });
    expect(await sent(page)).toEqual([]);
    await page.mouse.up();
    await expect.poll(async () => (await sent(page)).length).toBe(2);
    const [first, second] = (await sent(page)).map(c => Number(c.data.brightness_pct));
    expect(Math.abs(first! - 40)).toBeLessThanOrEqual(1); expect(Math.abs(second! - 20)).toBeLessThanOrEqual(1);
    // One lamp alone, then a touch puts the room out.
    await inside.getByRole('button', { name: 'Lumière', exact: true }).click(); await inside.locator('.aims').getByRole('button').nth(2).click();
    await inside.getByRole('slider').press('ArrowRight');
    await expect.poll(async () => (await sent(page)).at(-1)).toMatchObject({ service: 'turn_on', data: { entity_id: 'light.circuit_2' } });
    await inside.locator('.aims').getByRole('button').first().click(); await expect(light).toBeVisible(); await inside.getByRole('button', { name: 'Éteindre', exact: true }).click();
    await expect.poll(async () => (await sent(page)).at(-1)).toEqual({ domain: 'light', service: 'turn_off', data: { entity_id: ['light.circuit_1', 'light.circuit_2'] } });
    await nexus(page).locator('.stools').getByRole('button', { name: 'Toute la maison' }).click();
    await expect(inside).toHaveCount(0); await expect(nexus(page).locator('.sbar')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('the photo is blurred behind the whole house, on a wide screen too and whatever the blur of the other panes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram', glassBlur: 0 })));
  for (const [width, height, least] of [[3440, 1300, 43], [390, 844, 14]] as const) {
    await page.setViewportSize({ width, height }); await page.goto('/?spatial&v2');
    await expect(viewer(page).locator('[data-room="living"]')).toBeVisible();
    const glass = await viewer(page).locator('.mist').evaluate(el => { const r = el.getBoundingClientRect(); return { blur: parseFloat(getComputedStyle(el).backdropFilter.slice(5)), x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2 }; });
    expect(glass.blur).toBeGreaterThanOrEqual(least);
    // Every room name stands where the glass is still thick.
    await expect.poll(() => viewer(page).evaluate((el, g) => Math.max(...Array.from(el.shadowRoot!.querySelectorAll<HTMLElement>('.labels [data-room]')).filter(e => e.style.visibility !== 'hidden').map(e => { const r = e.getBoundingClientRect(); return Math.hypot((r.left + r.width / 2 - g.x) / g.w, (r.top + r.height / 2 - g.y) / g.h); })), glass)).toBeLessThan(.73);
  }
});

test('from afar the furniture and what is closed step back, and a dark room keeps its lamp sign for the mouse; inside a room all is there', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await choose(page); await page.goto('/?spatial&v2&furnished');
  const kitchen = viewer(page).locator('.room-marker[data-room="kitchen"]');
  await expect(kitchen).toBeVisible();
  const light = (state: string) => nexus(page).evaluate((el, state) => {
    const view = el as HTMLElement & { hass: { states: Record<string, { entity_id: string; state: string; attributes: object }> } }, states = { ...view.hass.states };
    for (const id of ['light.circuit_1', 'light.circuit_2']) states[id] = { ...states[id]!, state };
    view.hass = { ...view.hass, states };
  }, state);
  const sign = kitchen.locator('.ambient-peek'), look = () => sign.evaluate(el => [getComputedStyle(el).opacity, getComputedStyle(el).pointerEvents]);
  await light('on'); await expect.poll(look).toEqual(['1', 'auto']);
  await light('off'); await expect.poll(look).toEqual(['0', 'auto']);
  await kitchen.locator('button').first().hover(); await expect.poll(look).toEqual(['1', 'auto']);
  // What is left of the furniture (large, then small), of a closed window and of an open one.
  type Part = { userData: { hush?: number | (() => number) } };
  const left = () => viewer(page).evaluate(el => {
    const scene = (el as unknown as { scene: { furnished: Map<string, { objects: Part[] }>; holders: Map<string, { object: Part }>; openingStates: Map<string, { open: boolean }>; hushed: (part: Part) => number } }).scene;
    const furniture = [...scene.furnished.values()].flatMap(f => f.objects).map(o => Math.round(scene.hushed(o) * 100) / 100), openings = [...scene.holders].filter(([key]) => scene.openingStates.has(key));
    const of = (open: boolean) => openings.filter(([key]) => scene.openingStates.get(key)!.open === open).map(([, { object }]) => scene.hushed(object));
    return { furniture: [...new Set(furniture)].sort(), closed: Math.max(...of(false)), open: Math.min(...of(true)) };
  });
  await expect.poll(left).toEqual({ furniture: [0, .34], closed: .36, open: 1 });
  await kitchen.locator('button').first().click();
  await expect.poll(left).toEqual({ furniture: [1], closed: 1, open: 1 });
});
