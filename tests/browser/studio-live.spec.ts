import { test, expect, type Page } from '@playwright/test';
import type { ProjectConfig } from '../../shared/models';

interface Session {
  change: (patch: Partial<ProjectConfig>, appearance?: Partial<ProjectConfig['appearance']>) => void;
  deploy: (value: boolean) => void;
  mount: (path: string) => void;
  disconnect: () => void;
  reconnect: () => void;
  pause: () => void;
  resume: () => void;
  reads: number;
}
declare global { interface Window { liveTest: Session } }

async function dashboard(page: Page, version: 1|2 = 2, deployed = true, admin = false) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(async ({ version, deployed, admin }) => {
    const projectModule = '/shared/project.ts', fixturesModule = '/tests/fixtures.ts';
    const { defaultProject } = await import(projectModule);
    const { home } = await import(fixturesModule);
    const snapshot = home(2);
    let revision = 0;
    let project: ProjectConfig = { ...defaultProject('Maison initiale'), interface: { version } };
    let push: (data: object) => void = () => undefined;
    let release: (() => void) | undefined, waiting: Promise<void> | undefined;
    const event = () => ({ revision, config_revision: revision, screens: project.interface?.screens ?? {}, deployed });
    const connection = Object.assign(new EventTarget(), {
      async subscribeMessage(send: typeof push, message: { type: string }) {
        if (message.type !== 'mp_glass/screens/subscribe') throw { code: 'unknown_command' };
        push = send;
        push(event());
        return () => { if (send === push) push = () => undefined; };
      },
    });
    const session: Session = window.liveTest = {
      reads: 0,
      change(patch, appearance) {
        project = { ...project, ...patch, appearance: { ...project.appearance, ...appearance } };
        revision++;
        push(event());
      },
      deploy(value) { deployed = value; push(event()); },
      disconnect() {
        connection.dispatchEvent(new Event('disconnected'));
        push = () => undefined;
      },
      reconnect() { connection.dispatchEvent(new Event('ready')); },
      pause() { waiting = new Promise(resolve => { release = resolve; }); },
      resume() { release?.(); waiting = undefined; },
      mount(path) {
        const config = result.views.find(v => v.path === path)!;
        const el = document.createElement(config.type.replace('custom:', '')) as HTMLElement & { hass: unknown; setConfig: (c: unknown) => void };
        el.setConfig(config);
        el.hass = hass;
        document.body.replaceChildren(el);
      },
    };
    const hass = {
      connection, language: 'fr', user: { id: 'guest', is_admin: admin }, states: snapshot.states,
      callService: async () => undefined,
      callWS: async (message: { type: string }) => {
        switch (message.type) {
          case 'mp_glass/project/get': {
            session.reads++;
            const copy = structuredClone({ revision, deployed, project });
            if (waiting) await waiting;
            return copy;
          }
          case 'get_states': return Object.values(snapshot.states);
          case 'config/area_registry/list': return snapshot.areas;
          case 'config/floor_registry/list': return snapshot.floors;
          case 'config/device_registry/list': return snapshot.devices;
          case 'config/entity_registry/list': return snapshot.entities;
          default: throw { code: 'unknown_command' };
        }
      },
    };
    const strategy = customElements.get('ll-strategy-dashboard-mp-glass') as unknown as {
      generate(config: object, hass: unknown): Promise<{views: { type: string; path: string }[]}>;
    };
    const result = await strategy.generate({}, hass);
    session.mount('home');
  }, { version, deployed, admin });
  return page.locator('mp-nexus-live-view');
}

test('v2 updates identity, wallpaper, navigation and plan, retains local preferences and never reloads', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ accent: '#33aa44' })));
  const live = await dashboard(page);
  const nexus = live.locator('mp-nexus-view-v2');
  await expect(nexus.locator('.brand b')).toHaveText('Maison initiale');
  await nexus.evaluate(el => { el.id = 'same-view'; });
  await page.evaluate(() => window.liveTest.change({
    project: { name: 'Villa des pins' }, navigation: { items: ['home', 'rooms'], showLabels: false },
    overrides: { 'stable-0': { name: 'Lustre des pins', areaId: 'kitchen' }, 'stable-1': { hidden: true } },
    spatial: { version: 1, enabled: true, floors: [{ id: 'f', name: 'Étage', elevation: 0, height: 3,
      rooms: [{ id: 'r', name: 'Grande cuisine', areaId: 'kitchen', polygon: [[0,0],[4,0],[4,4],[0,4]] }] }] },
  }, { accent: '#cc3344', logoMark: 'VP', radius: 32, glassBlur: 15, backgroundDim: 0.3, backgroundPosition: 'left', showClock: false,
    eyebrow: 'Bienvenue chez vous', subtitle: 'Le jardin est ouvert', quote: 'Bienvenue au domaine',
    cardStyle: 'compact', cardGap: 18, cardColumns: 3, iconStyle: 'orb', density: 'compact', showCardDetails: false, showBrightness: false }));
  await expect(nexus.locator('.brand b')).toHaveText('Villa des pins');
  await expect(nexus).toHaveAttribute('id', 'same-view');
  await expect(nexus.locator('.logo')).toHaveText('VP');
  await expect(nexus.locator('.dhead .clock')).toHaveCount(0);
  await expect(nexus.locator('.dhead nav a[href$="/lights"]')).toHaveCount(0);
  await expect(nexus.locator('.dhead nav a span:not(.mp-icon)')).toHaveCount(0);
  expect(await nexus.evaluate(el => [el.style.getPropertyValue('--mp-radius'), el.style.getPropertyValue('--mp-accent')])).toEqual(['32px', '#33aa44']);
  await expect(nexus.locator('.backdrop').first()).toHaveCSS('background-position', '0% 50%');
  await expect(nexus.getByText('Le jardin est ouvert')).toHaveCount(1);
  await expect(nexus.locator('footer')).toHaveText('Bienvenue au domaine');
  const plan = await nexus.locator('mp-spatial-viewer').evaluate(el => (el as HTMLElement & { plan: ProjectConfig['spatial'] }).plan);
  expect(plan!.floors[0]!.rooms[0]).toMatchObject({ name: 'Grande cuisine', entityIds: ['light.circuit_0'] });
  await page.evaluate(() => window.liveTest.mount('lights'));
  await expect(live.getByText('Lustre des pins', { exact: true }).first()).toBeVisible();
  await expect(live.locator('.tl .more')).toHaveCount(0);
  await expect(live.locator('.tl.dimm')).toHaveCount(0);
  await expect(live.locator('.tgrid').first()).toHaveCSS('gap', '18px');
  await expect(live.locator('.tl .ti').first()).toHaveCSS('border-radius', '50%');
  expect(await page.evaluate(() => window.liveTest.reads)).toBe(2);
});

test('classic cards update and an interface switch works on paths reserved at startup', async ({ page }) => {
  const live = await dashboard(page, 1);
  const classic = live.locator('mp-glass-view-v5');
  await expect(classic.locator('mp-glass-light-v4')).toHaveCount(2);
  await page.evaluate(() => window.liveTest.change({
    project: { name: 'Villa test' }, overrides: { 'stable-0': { name: 'Lustre du salon' }, 'stable-1': { hidden: true } },
  }, { showBrightness: false, showCardDetails: false, showHero: false, cardStyle: 'compact' }));
  await expect(classic.locator('mp-glass-light-v4')).toHaveCount(1);
  await expect(classic.locator('mp-glass-light-v4 h2')).toHaveText('Lustre du salon');
  await expect(classic.locator('mp-glass-light-v4 .dimmer')).toHaveCount(0);
  await expect(classic).toHaveAttribute('card-style', 'compact');
  await page.evaluate(() => window.liveTest.change({ interface: { version: 2 } }));
  await expect(live.locator('mp-nexus-view-v2 .brand b')).toHaveText('Villa test');
  await page.evaluate(() => window.liveTest.mount('plus'));
  await expect(live.locator('mp-nexus-view-v2 .main .title').first()).toHaveText('Plus');
  await page.evaluate(() => window.liveTest.change({ interface: { version: 1 } }));
  await expect(classic.locator('.brand strong')).toHaveText('Villa test');
});

test('deployment takes effect even without a new revision and a late read cannot reopen a draft', async ({ page }) => {
  const live = await dashboard(page, 2, false);
  await expect(live.getByRole('status')).toContainText('installateur');
  await page.evaluate(() => window.liveTest.deploy(true));
  await expect(live.locator('.brand b')).toHaveText('Maison initiale');
  await page.evaluate(() => { window.liveTest.pause(); window.liveTest.change({ project: { name: 'Nouveau projet' } }); });
  await expect.poll(() => page.evaluate(() => window.liveTest.reads)).toBe(3);
  await page.evaluate(() => { window.liveTest.deploy(false); window.liveTest.resume(); });
  await expect(live.getByRole('status')).toContainText('installateur');
  await expect(live.locator('mp-nexus-view-v2')).toHaveCount(0);
  await page.evaluate(() => window.liveTest.deploy(true));
  await expect(live.locator('.brand b')).toHaveText('Nouveau projet');
});

test('a later save wins over a delayed project response, even while the Studio is in draft for occupants', async ({ page }) => {
  const live = await dashboard(page, 2, false, true);
  await expect(live.locator('.brand b')).toHaveText('Maison initiale');
  await page.evaluate(() => { window.liveTest.pause(); window.liveTest.change({ project: { name: 'Premier choix' } }); });
  await expect.poll(() => page.evaluate(() => window.liveTest.reads)).toBe(2);
  await page.evaluate(() => { window.liveTest.change({ project: { name: 'Dernier choix' } }); window.liveTest.resume(); });
  await expect(live.locator('.brand b')).toHaveText('Dernier choix');
  await page.evaluate(() => window.liveTest.deploy(true));
  await expect(live.locator('.brand b')).toHaveText('Dernier choix');
});

test('a silent reconnect catches up on missed Studio saves and keeps receiving changes without a reload', async ({ page }) => {
  const live = await dashboard(page);
  const title = live.locator('.brand b');
  await expect(title).toHaveText('Maison initiale');
  await live.evaluate(node => { node.id = 'still-open'; });
  await page.evaluate(() => window.liveTest.disconnect());
  await expect(live.locator('.connection-status')).toBeVisible();
  await page.evaluate(() => {
    window.liveTest.change({ project: { name: 'Premier choix' } });
    window.liveTest.change({ project: { name: 'Maison au retour' } });
    window.liveTest.reconnect();
  });
  await expect(title).toHaveText('Maison au retour', { timeout: 10000 });
  await page.evaluate(() => window.liveTest.change({ project: { name: 'Dernier choix' } }));
  await expect(title).toHaveText('Dernier choix');
  await expect(live).toHaveAttribute('id', 'still-open');
  expect(await page.evaluate(() => window.liveTest.reads)).toBe(3);
});

test('presence saved in the Studio reaches two screens at once, each with its own profile, without a reload', async ({ page, browser }) => {
  const other = await browser.newPage();
  try {
    const screens = { screen_wall: { name: 'Salon', style: 'original' as const }, screen_tv: { name: 'TV', style: 'original' as const, presence: { show: false } } };
    const spatial = { version: 1 as const, enabled: true, floors: [{ id: 'f', name: 'Étage', elevation: 0, height: 3, rooms: [{ id: 'r', name: 'Cuisine', polygon: [[0,0],[4,0],[4,4],[0,4]] as [number, number][] }] }] };
    const views = [];
    for (const [target, profile] of [[page, 'screen_wall'], [other, 'screen_tv']] as const) {
      await target.addInitScript(id => localStorage.setItem('mp-nexus.home-layout', JSON.stringify({ profile: id, style: 'original' })), profile);
      const live = await dashboard(target);
      await live.evaluate(element => {
        const view = element as HTMLElement & { hass: { states: object } };
        view.hass = { ...view.hass, states: { ...view.hass.states, 'sensor.tel_zone': { entity_id: 'sensor.tel_zone', state: 'Cuisine', attributes: { suivi: 'a_proximite', appareil: 'Téléphone de Camille', type: 'tel', distance: 2 } } } };
      });
      await target.evaluate(patch => window.liveTest.change(patch), { spatial, interface: { version: 2 as const, screens } });
      await live.locator('mp-nexus-view-v2').evaluate(el => { el.id = 'same-view'; });
      views.push(live);
    }
    const [wall, tv] = views as [typeof views[0], typeof views[0]];
    await expect(wall!.locator('.beacon')).toHaveAttribute('title', /Téléphone de Camille/);
    await expect(tv!.locator('.room-marker').first()).toBeAttached();
    await expect(tv!.locator('.beacon')).toHaveCount(0);
    for (const target of [page, other]) await target.evaluate(patch => window.liveTest.change(patch), { presence: { identities: false } });
    await expect(wall!.locator('.beacon')).toHaveAttribute('title', /^Appareil suivi · Cuisine$/);
    await expect(tv!.locator('.beacon')).toHaveCount(0);
    await other.evaluate(patch => window.liveTest.change(patch), { presence: {}, interface: { version: 2 as const, screens: { ...screens, screen_tv: { name: 'TV', style: 'original' as const } } } });
    await expect(tv!.locator('.beacon')).toHaveCount(1);
    // A change missed while disconnected arrives with the subscription that follows.
    await page.evaluate(() => { window.liveTest.disconnect(); window.liveTest.change({ presence: { enabled: false } }); window.liveTest.reconnect(); });
    await expect(wall!.locator('.beacon')).toHaveCount(0, { timeout: 8000 });
    // The profile of the TV removed: the settings of the home apply.
    await other.evaluate(patch => window.liveTest.change(patch), { presence: { identities: false }, interface: { version: 2 as const, screens: {} } });
    await expect(tv!.locator('.beacon')).toHaveAttribute('title', /^Appareil suivi/);
    for (const view of views) await expect(view.locator('mp-nexus-view-v2')).toHaveAttribute('id', 'same-view');
  } finally { await other.close(); }
});
