import { test, expect, type Page } from '@playwright/test';
import type { ScreenProfiles } from '../../shared/models';

const demo = '?v2&spatial&music&floors&laundry&security&scenes';
async function open(page: Page, path = '/', screens?: ScreenProfiles) {
  await page.goto(path + demo);
  const nexus = page.locator('mp-nexus-view-v2');
  await expect(nexus.locator('.app')).toBeVisible();
  if (screens) await nexus.evaluate((el, profiles) => {
    const view = el as HTMLElement & { spatial: unknown; setConfig: (config: object) => void };
    view.setConfig({ mp_view_kind: location.pathname === '/' ? 'home' : 'plus', mp_spatial: view.spatial, mp_screens: profiles });
  }, screens);
  return nexus;
}
async function picker(page: Page, screens?: ScreenProfiles) {
  const view = await open(page, '/plus', screens);
  await view.getByRole('button', { name: /^Apparence/ }).click();
  return view.locator('.hs-picker');
}

test('Original by default, local Maison survives reload and rotation, another screen stays independent', async ({ browser, page }) => {
  test.slow();
  const second = await browser.newPage();
  try {
    await page.setViewportSize({ width: 1180, height: 820 });
    const nexus = await open(page);
    await expect(nexus.locator('.app')).toHaveAttribute('data-home', 'original');
    await (await picker(page)).locator('[data-style=maison]').click();
    await open(page);
    await page.reload();
    await expect(nexus.locator('.home-shelf .tl')).toHaveCount(4);
    await page.setViewportSize({ width: 820, height: 1180 });
    await expect(nexus.locator('.main .home-favorites')).toBeVisible();
    const other = await open(second);
    await expect(other.locator('.app')).toHaveAttribute('data-home', 'original');
    const choices = await picker(second);
    await choices.locator('[data-style=activite]').click();
    await choices.getByRole('checkbox').check();
    await second.setViewportSize({ width: 1920, height: 1080 });
    await open(second);
    await expect(other.locator('.activity-player .player')).toBeVisible();
    await second.keyboard.press('ArrowRight');
    await expect(other.locator('.app :focus')).toHaveCount(1);
    await other.getByRole('button', { name: 'Replier le lecteur' }).click();
    await expect(other.locator('.app')).toHaveAttribute('data-wide', '');
    await other.getByRole('button', { name: 'Déplier le lecteur' }).click();
    await expect(other.locator('.activity-player .player')).toBeVisible();
    await expect(nexus.locator('.app')).toHaveAttribute('data-home', 'maison');
  } finally { await second.close(); }
});

async function openStudio(page: Page, initial?: ScreenProfiles) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const nexus = await open(page);
  await nexus.evaluate(async (node, screens) => {
    const projectModule = '/shared/project.ts', fixturesModule = '/tests/fixtures.ts';
    const { defaultProject } = await import(projectModule);
    const { home } = await import(fixturesModule);
    const snapshot = home(1);
    let record = { revision: 0, project: { ...defaultProject(), interface: { version: 2, screens }, spatial: (node as HTMLElement & { spatial: unknown }).spatial } };
    const panel = document.createElement('mp-glass-settings');
    Object.assign(panel, { panel: { component_name: 'mp-glass-settings' }, hass: {
      connection: {}, states: snapshot.states, language: 'fr', user: { id: 'test', is_admin: true },
      callWS: async (message: { type: string; project: typeof record.project }) => {
        switch (message.type) {
          case 'mp_glass/project/get': return structuredClone(record);
          case 'mp_glass/project/save': {
            record = { revision: record.revision + 1, project: message.project };
            Object.assign(window, { savedScreens: record.project.interface.screens });
            const publish = (window as unknown as { publish?: (revision: number, profiles: ScreenProfiles) => Promise<void> }).publish;
            await publish?.(record.revision, record.project.interface.screens ?? {});
            return structuredClone(record);
          }
          case 'config/area_registry/list': return snapshot.areas;
          case 'config/floor_registry/list': return snapshot.floors;
          case 'config/device_registry/list': return snapshot.devices;
          case 'config/entity_registry/list': return snapshot.entities;
          case 'lovelace/dashboards/list': return [];
          default: throw Error('unexpected command ' + message.type);
        }
      },
    } });
    document.body.replaceChildren(panel);
  }, initial);
  const studio = page.locator('mp-glass-settings');
  await studio.locator('.rail button').filter({ hasText: 'Écrans' }).click();
  return studio;
}

test('Studio saves independent profiles, a phone follows one profile, then returns to Original if removed', async ({ page }) => {
  const studio = await openStudio(page);
  const nexus = page.locator('mp-nexus-view-v2');
  const here = studio.locator('[data-profile=here]');
  await here.locator('summary').click();
  await expect(here.locator('[data-style=original]')).toHaveAttribute('aria-pressed', 'true');
  await here.locator('[data-style=maison]').click();
  for (const name of ['Tablette salon', 'Ordinateur']) {
    await studio.locator('form.add input').fill(name);
    await studio.getByRole('button', { name: 'Ajouter un écran' }).click();
  }
  // The screen just added is open: what is chosen on it shows in the real Nexus beside.
  const wall = studio.locator('.fold').filter({ hasText: 'Tablette salon' }), beside = studio.locator('.nexus .app');
  await studio.locator('.fold').filter({ hasText: 'Ordinateur' }).locator('[data-style=activite]').click();
  await expect(beside).toHaveAttribute('data-home', 'activite');
  await wall.locator('summary').click();
  await wall.locator('[data-style=immersion]').click();
  await wall.getByLabel('Pièce au démarrage').selectOption('living');
  await expect(beside).toHaveAttribute('data-home', 'immersion');
  await expect(beside.locator('.room-strip [aria-pressed=true]')).toHaveText('Salon');
  await studio.locator('.top-actions').getByRole('button', { name: 'Enregistrer', exact: true }).click();
  const saved = await page.evaluate(() => (window as unknown as { savedScreens: ScreenProfiles }).savedScreens);
  expect(Object.values(saved)).toEqual([{ name: 'Tablette salon', style: 'immersion', roomId: 'living' }, { name: 'Ordinateur', style: 'activite' }]);
  await page.setViewportSize({ width: 390, height: 844 });
  const choice = await picker(page, saved);
  await expect(choice.locator('[data-style=maison]')).toHaveAttribute('aria-pressed', 'true');
  const id = Object.keys(saved)[0]!;
  await choice.locator('select').first().selectOption(id);
  await open(page, '/', saved);
  const controls = nexus.locator('.plan3d mp-spatial-viewer .rail');
  await expect(controls).toBeVisible();
  const toolbar = (await controls.boundingBox())!, layers = (await nexus.locator('.layers').boundingBox())!;
  expect(toolbar.y + toolbar.height).toBeLessThanOrEqual(layers.y);
  await expect(nexus.locator('.room-strip [aria-pressed=true]')).toHaveText('Salon');
  await expect(nexus.locator('.inline-room .tl').first()).toBeVisible();
  expect(await nexus.locator('.main > .body').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await nexus.locator('.room-strip').getByText('Cuisine').click();
  await expect(nexus.locator('.room-strip [aria-pressed=true]')).toHaveText('Cuisine');
  await open(page, '/', { ...saved, [id]: { name: 'Tablette salon', style: 'maison' } });
  await expect(nexus.locator('.app')).toHaveAttribute('data-home', 'maison');
  await open(page, '/', {});
  await expect(nexus.locator('.app')).toHaveAttribute('data-home', 'original');
});


test('a screen can unlink a shared profile and keep an independent local style', async ({ page }) => {
  const saved = { screen_wall: { style: 'maison', name: 'Entrée' } } as const;
  const choice = await picker(page, saved);
  const selector = choice.locator('select').first();
  await selector.selectOption('screen_wall');
  await expect(choice.locator('[data-style=maison]')).toBeDisabled();
  await selector.selectOption('');
  await expect(choice.locator('[data-style=maison]')).toBeEnabled();
  await choice.locator('[data-style=immersion]').click();
  await choice.locator('select').last().selectOption('living');
  const view = await open(page, '/', saved);
  await expect(view.locator('.room-strip [aria-pressed=true]')).toHaveText('Salon');
  await view.locator('.room-strip').getByText('Maison', { exact: true }).click();
  await expect(view.locator('.side .hd')).toContainText('En ce moment');
  await page.reload();
  await expect(view.locator('.room-strip [aria-pressed=true]')).toHaveText('Salon');
});

type ScreenUpdate = { revision: number; screens: ScreenProfiles };
type Receiver = Window & { deliver?: (update: ScreenUpdate) => void };

async function attachScreen(page: Page, profile: string, initial: ScreenUpdate) {
  await page.addInitScript(id => localStorage.setItem('mp-nexus.home-layout', JSON.stringify({ profile: id })), profile);
  const view = await open(page);
  await view.evaluate((node, data) => {
    const el = node as HTMLElement & { hass: { connection: object } };
    const connection = {
      async subscribeMessage(send: (snapshot: ScreenUpdate) => void, message: { type: string }) {
        if (message.type !== 'mp_glass/screens/subscribe') throw { code: 'unknown_command' };
        (window as Receiver).deliver = send;
        send(data);
        return () => { delete (window as Receiver).deliver; };
      },
    };
    el.hass = { ...el.hass, connection };
    el.dataset.session = 'same-page';
  }, initial);
  await page.waitForFunction(() => !!(window as Receiver).deliver);
  return view;
}

test('saving in Studio updates two open screens independently, without a navigation', async ({ page, browser }) => {
  test.setTimeout(60000);
  const initial: ScreenUpdate = { revision: 0, screens: {
    screen_a: { name: 'Tablette', style: 'maison' },
    screen_b: { name: 'Ordinateur', style: 'immersion', roomId: 'living' },
  } };
  const wall = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  const desk = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    const a = await attachScreen(wall, 'screen_a', initial);
    const b = await attachScreen(desk, 'screen_b', initial);
    await expect(a.locator('.home-shelf')).toBeVisible();
    await b.locator('.room-strip').getByText('Cuisine').click();
    // Relay only the committed screen snapshot across three isolated browser contexts.
    await page.exposeFunction('publish', async (revision: number, screens: ScreenProfiles) => {
      for (const target of [wall, desk]) {
        await target.evaluate(data => (window as Receiver).deliver!(data), { revision, screens });
      }
    });
    const studio = await openStudio(page, initial.screens);
    const profile = studio.locator('[data-profile=screen_a]');
    await profile.locator('summary').click();
    const save = studio.locator('.top-actions').getByRole('button', { name: 'Enregistrer', exact: true });
    await profile.locator('[data-style=activite]').click();
    await expect(a.locator('.app')).toHaveAttribute('data-home', 'maison');
    await save.click();
    await expect(a.locator('.activity-player')).toBeVisible();
    await expect(b.locator('.room-strip [aria-pressed=true]')).toHaveText('Cuisine');
    await profile.locator('[data-style=immersion]').click();
    await profile.getByLabel('Pièce au démarrage').selectOption('living');
    await profile.getByLabel('Affichage TV et navigation par flèches').check();
    await studio.locator('[data-profile=screen_b] summary').click();
    await studio.locator('[data-profile=screen_b]').getByRole('button', { name: 'Retirer cet écran' }).click();
    await save.click();
    await expect(a.locator('.room-strip [aria-pressed=true]')).toHaveText('Salon');
    await expect(a).toHaveAttribute('tv-display', '');
    await expect(b.locator('.app')).toHaveAttribute('data-home', 'original');
    await expect(a).toHaveAttribute('data-session', 'same-page');
    await expect(b).toHaveAttribute('data-session', 'same-page');
  } finally { await wall.close(); await desk.close(); }
});

test('an open view follows its replacement connection and ignores messages from the old socket', async ({ page }) => {
  const view = await attachScreen(page, 'screen_a', { revision: 1, screens: { screen_a: { name: 'Mur', style: 'maison' } } });
  await expect(view.locator('.app')).toHaveAttribute('data-home', 'maison');
  await view.evaluate(node => {
    const el = node as HTMLElement & { hass: { connection: object } };
    const previous = (window as Receiver).deliver!;
    const connection = {
      async subscribeMessage(send: (snapshot: ScreenUpdate) => void, message: { type: string }) {
        if (message.type !== 'mp_glass/screens/subscribe') throw { code: 'unknown_command' };
        send({ revision: 2, screens: { screen_a: { name: 'Mur', style: 'activite' } } });
        previous({ revision: 3, screens: {} });
        return () => undefined;
      },
    };
    el.hass = { ...el.hass, connection };
  });
  await expect(view.locator('.activity-player')).toBeVisible();
  await expect(view).toHaveAttribute('data-session', 'same-page');
});
