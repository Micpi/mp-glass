import { test, expect, type Page } from '@playwright/test';

const PHONE = 'sensor.camille_telephone_zone', WATCH = 'sensor.camille_montre_zone', KEYS = 'sensor.cles_zone';
type Viewer = HTMLElement & { hass: { user?: object; states: Record<string, { state: string; attributes: Record<string, unknown> }> }; presence: object; screenPresence: object; updateComplete: Promise<unknown> };
/** What Home Assistant and the Studio hand to the plan. */
const set = (page: Page, props: { presence?: object; screenPresence?: object; user?: object; zones?: Record<string, [string, object?]> }) => page.locator('mp-spatial-viewer').evaluate(async (element, { presence, screenPresence, user, zones }) => {
  const viewer = element as Viewer;
  if (presence) viewer.presence = presence;
  if (screenPresence) viewer.screenPresence = screenPresence;
  const states = { ...viewer.hass.states };
  for (const [id, [state, attributes]] of Object.entries(zones ?? {})) states[id] = { ...states[id]!, state, attributes: { ...states[id]!.attributes, area_id: null, ...attributes } };
  viewer.hass = { ...viewer.hass, ...(user ? { user } : {}), states };
  await viewer.updateComplete;
}, props);
const open = async (page: Page, query = '') => {
  await page.goto('/?spatial&nearby' + query);
  await expect(page.locator('.beacon')).toHaveCount(3);
  // The markers get their place once the 3D is loaded.
  await expect(page.locator(`[data-beacon="${PHONE}"]`)).toBeVisible();
};

test('settings apply to markers in place: people, colours, names, distance, size', async ({ page }) => {
  await open(page);
  await set(page, { zones: { [WATCH]: ['Salon', { personne: 'person.camille' }] }, presence: { mode: 'people', distance: 'marker', people: { 'person.camille': { color: '#ff0000' } } } });
  await expect(page.locator('.beacon')).toHaveCount(2);
  const person = page.locator('[data-beacon="person.camille"]');
  await expect(person).toHaveAttribute('title', /Salon.*d’après l’appareil « Montre »/);
  await expect(person.locator('.far')).toHaveText('≈ 2 m');
  expect(await person.evaluate(e => (e as HTMLElement).style.getPropertyValue('--tone'))).toBe('#ff0000');
  const small = (await person.boundingBox())!.height;
  await set(page, { presence: { showNames: false, size: 1.5, hiddenKinds: ['cle'] } });
  await expect(page.locator('.beacon')).toHaveCount(2);
  await expect(page.locator('.beacon .who')).toHaveCount(0);
  expect((await page.locator(`[data-beacon="${PHONE}"]`).boundingBox())!.height).toBeGreaterThan(small * 1.3);
});

test('masked identities leave no name, photo, colour or entity in the page', async ({ page }) => {
  await open(page);
  await page.locator(`[data-beacon="${KEYS}"]`).click();
  await expect(page.locator('mp-glass-detail dialog')).toBeVisible();
  await set(page, { presence: { guest: true }, screenPresence: { identities: true } });
  await expect(page.locator('mp-glass-detail dialog')).toHaveCount(0);
  await expect(page.locator('.beacon')).toHaveCount(3);
  const markup = await page.locator('.beacon').evaluateAll(all => all.map(e => e.outerHTML).join());
  for (const secret of ['Téléphone', 'Montre', 'Clés', 'camille', 'cles', '<img', ' m du']) expect(markup).not.toContain(secret);
  await page.locator('.beacon').first().click({ force: true });
  await expect(page.locator('mp-glass-detail dialog')).toHaveCount(0);
});

test('a screen or an account without presence gets neither markers nor the button; the local choice still hides', async ({ page }) => {
  await open(page);
  const toggle = page.getByRole('button', { name: 'Appareils à proximité' });
  await set(page, { screenPresence: { show: false } });
  await expect(page.locator('.beacon')).toHaveCount(0);
  await expect(toggle).toHaveCount(0);
  await set(page, { screenPresence: {}, presence: { audience: 'household' }, user: { id: 'guest', is_admin: false } });
  await expect(page.locator('.beacon')).toHaveCount(0);
  await set(page, { presence: {} });
  await expect(page.locator('.beacon')).toHaveCount(3);
  await toggle.click();
  await set(page, { presence: { enabled: true } });
  await expect(page.locator('.beacon')).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('a marker waits before changing room, and fades through a short loss', async ({ page }) => {
  await open(page);
  await set(page, { presence: { settle: 2 } });
  const phone = page.locator(`[data-beacon="${PHONE}"]`);
  await set(page, { zones: { [PHONE]: ['Chambre'] } });
  await expect(phone).toHaveAttribute('title', /Salon/);
  // Nothing else arrives from Home Assistant: the plan moves it by itself.
  await expect(phone).toHaveAttribute('title', /Chambre/, { timeout: 6000 });
  await page.locator('mp-spatial-viewer').evaluate((element, id) => {
    const viewer = element as Viewer;
    viewer.hass = { ...viewer.hass, states: { ...viewer.hass.states, [id]: { ...viewer.hass.states[id]!, state: 'unavailable', attributes: {} } } };
  }, PHONE);
  await expect(phone).toHaveAttribute('data-stale', '');
  await expect(phone).toHaveAttribute('title', /Chambre · signal ancien/);
});

test('a device goes from one floor to another, and several share a room without overlapping', async ({ page }) => {
  await open(page, '&floors');
  const phone = page.locator(`[data-beacon="${PHONE}"]`), before = (await phone.boundingBox())!;
  await set(page, { zones: { [PHONE]: ['Suite parentale'] } });
  await expect(phone).toHaveAttribute('title', /Suite parentale/);
  await expect.poll(async () => { const box = await phone.boundingBox(); return box ? Math.hypot(box.x - before.x, box.y - before.y) : 0; }).toBeGreaterThan(40);
  await set(page, { zones: { [PHONE]: ['Chambre Léo'], [WATCH]: ['Chambre Léo'], [KEYS]: ['Chambre Léo'] }, presence: { motion: false } });
  await expect.poll(async () => {
    const boxes = await page.locator('.beacon').evaluateAll(all => all.map(e => e.getBoundingClientRect()).map(r => [r.left, r.right, r.top, r.bottom] as const));
    return boxes.length === 3 && boxes.every((a, i) => boxes.slice(i + 1).every(b => a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2]));
  }).toBe(true);
});

test('hundreds of moves keep the same scene and release what they drew', async ({ page }) => {
  await open(page);
  const result = await page.locator('mp-spatial-viewer').evaluate(async (element, id) => {
    const viewer = element as Viewer & { scene: { setFloors: (...args: unknown[]) => void; renderer: { info: { memory: { geometries: number; textures: number } } }; beaconFrame: number } };
    let drawn = 0;
    const scene = viewer.scene, original = scene.setFloors.bind(scene);
    scene.setFloors = (...args) => { drawn++; original(...args); };
    const settle = async () => { await viewer.updateComplete; await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); };
    const move = async (i: number) => {
      const old = viewer.hass.states[id]!;
      viewer.hass = { ...viewer.hass, states: { ...viewer.hass.states, [id]: { ...old, state: ['Salon', 'Absent', 'Chambre', 'Cuisine'][i % 4]!, attributes: { ...old.attributes, area_id: null, distance: i % 3 ? 1 : null } } } };
      await viewer.updateComplete;
      if (i % 20 === 0) await new Promise(requestAnimationFrame);
    };
    for (let i = 0; i < 24; i++) await move(i);
    await settle();
    const before = { ...scene.renderer.info.memory };
    for (let i = 0; i < 200; i++) await move(i);
    for (let i = 0; i < 24; i++) await move(i);
    await settle();
    const after = { ...scene.renderer.info.memory };
    viewer.presence = { motion: false };
    await settle();
    return { before, after, drawn, same: viewer.scene === scene, frame: scene.beaconFrame };
  }, PHONE);
  expect(result.after).toEqual(result.before);
  expect(result).toMatchObject({ drawn: 0, same: true, frame: 0 });
});

test('the Studio edits, undoes and saves presence, for the home and for one screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  await page.evaluate(async phone => {
    const projectModule = '/shared/project.ts', fixturesModule = '/tests/fixtures.ts', planModule = '/shared/spatial.ts';
    const { defaultProject } = await import(projectModule), { home } = await import(fixturesModule), { examplePlan } = await import(planModule);
    const snapshot = home(1), panel = document.createElement('mp-glass-settings');
    let record = { revision: 0, project: { ...defaultProject(), spatial: examplePlan(), interface: { version: 2, screens: { screen_tv: { name: 'Télévision', style: 'original' } } } } };
    Object.assign(panel, { hass: { connection: {}, language: 'fr', user: { id: 'test', is_admin: true },
      states: { ...snapshot.states, 'person.camille': { entity_id: 'person.camille', state: 'home', attributes: { friendly_name: 'Camille' } },
        [phone]: { entity_id: phone, state: 'Récepteur 1', attributes: { suivi: 'a_proximite', appareil: 'Téléphone', type: 'tel', distance: 1 } } },
      callWS: async (message: { type: string; project: typeof record.project }) => {
        switch (message.type) {
          case 'mp_glass/project/get': return structuredClone(record);
          case 'mp_glass/project/save': record = { revision: record.revision + 1, project: message.project }; Object.assign(window, { saved: message.project }); return structuredClone(record);
          case 'config/area_registry/list': return snapshot.areas;
          case 'config/floor_registry/list': return snapshot.floors;
          case 'config/device_registry/list': return snapshot.devices;
          case 'config/entity_registry/list': return snapshot.entities;
          default: return [];
        }
      } } });
    document.body.replaceChildren(panel);
  }, PHONE);
  const studio = page.locator('mp-glass-settings');
  await studio.locator('.rail button', { hasText: 'Personnes' }).click();
  const fold = (name: string) => studio.locator('.pe details > summary').filter({ hasText: name }).click();
  await fold('Marqueurs');
  await studio.getByLabel('Regroupement', { exact: true }).selectOption('people');
  await fold('Types d’appareils');
  await studio.getByLabel('Clés', { exact: true }).uncheck();
  await fold('Confidentialité');
  await studio.getByLabel('Mode invité : tout anonymiser').check();
  await studio.getByRole('button', { name: 'Annuler la dernière modification' }).click();
  await expect(studio.getByLabel('Mode invité : tout anonymiser')).not.toBeChecked();
  await fold('Téléphone');
  // Once given to someone, the device stands under that person, whose line opens.
  await studio.getByLabel('Occupant associé à Téléphone').selectOption('person.camille');
  await studio.getByLabel('Couleur de Camille').fill('#123456');
  await fold('Récepteurs et pièces');
  await expect(studio.locator('[data-receiver] option').first()).toHaveText('Automatique : aucune pièce trouvée');
  await studio.getByLabel('Pièce du récepteur Récepteur 1').selectOption('living');
  await studio.getByLabel('Attente avant un changement de pièce').fill('15');
  await studio.locator('.rail button', { hasText: 'Écrans' }).click();
  await studio.locator('[data-profile=screen_tv] summary').click();
  await studio.getByLabel('Identités sur Télévision').uncheck();
  await studio.locator('.top-actions').getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(studio.locator('.save-note')).toBeVisible();
  expect(await page.evaluate(() => { const { presence, interface: ui } = (window as unknown as { saved: { presence: object; interface: object } }).saved; return { presence, ui }; })).toEqual({
    presence: { mode: 'people', hiddenKinds: ['cle'], devices: { [PHONE]: { person: 'person.camille' } }, people: { 'person.camille': { color: '#123456' } }, receivers: { 'Récepteur 1': 'living' }, settle: 15 },
    ui: { version: 2, screens: { screen_tv: { name: 'Télévision', style: 'original', presence: { identities: false } } } },
  });
  await page.setViewportSize({ width: 390, height: 844 });
  // The Studio measures itself, then lays out again on the next frame.
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});

for (const style of ['original', 'maison', 'immersion', 'activite']) {
  test(`markers stand on the plan of the ${style} style, and stay off the screensaver`, async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem('mp-nexus.home-layout', JSON.stringify({ style: value })), style);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?v2&spatial&nearby&music');
    const nexus = page.locator('mp-nexus-view-v2');
    await expect(nexus.locator('.app')).toHaveAttribute('data-home', style);
    await expect(nexus.locator('.beacon').first()).toBeVisible();
    await nexus.evaluate(element => { Object.assign(element, { saving: true, saverSince: Date.now() }); });
    await expect(nexus.locator('.saver')).toBeVisible();
    await expect(nexus.locator('.saver .beacon')).toHaveCount(0);
  });
}
