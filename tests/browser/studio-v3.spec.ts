import { test, expect, type Locator, type Page } from '@playwright/test';
import type { ProjectConfig } from '../../shared/models';
import { openStudio } from './studio-fixture';

const screens = { screen_tv: { name: 'Télévision', style: 'original' as const, presence: { identities: false } } };
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const inside = async (page: Page, locator: Locator) => {
  const box = (await locator.boundingBox())!, { width, height } = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(height);
};

for (const [name, width, height] of [['wide', 1920, 1080], ['desktop', 1440, 900], ['laptop', 1280, 720], ['tablet', 1024, 768], ['portrait', 820, 1180], ['phone', 390, 844], ['small phone', 320, 640]] as const) {
  test(`the bar keeps every action on a ${name}, with a draft and unsaved edits`, async ({ page }) => {
      await page.setViewportSize({ width, height });
    const studio = await openStudio(page, { deployed: false, query: '&section=identity' });
    await studio.getByLabel('Nom de la maison').fill('Une maison au nom vraiment très long pour la barre');
    await expect(studio.getByText('Modifications non enregistrées')).toBeVisible();
    await expect(studio.getByText('Brouillon : dashboard masqué')).toBeVisible();
    const bar = (await studio.locator('.topbar').boundingBox())!;
    for (const action of [studio.getByRole('button', { name: 'Enregistrer', exact: true }), studio.getByRole('button', { name: 'Déployer' }), studio.getByRole('button', { name: 'Annuler la dernière modification' }), studio.getByLabel('Autres actions')]) {
      const box = (await action.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(bar.x); expect(box.x + box.width).toBeLessThanOrEqual(bar.x + bar.width);
    }
    await studio.getByLabel('Autres actions').click();
    await inside(page, studio.locator('.topbar .more-menu'));
    await expect(studio.getByRole('button', { name: 'Exporter' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(studio.getByRole('button', { name: 'Exporter' })).toBeHidden();
    expect(await overflow(page)).toBeLessThanOrEqual(1);
  });
}

test('the search reaches every setting it knows, under the words its section shows', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { project: { interface: { version: 2, screens } } });
  await expect(studio.getByRole('heading', { name: /Tout est prêt/ })).toBeVisible();
  const missed = await studio.evaluate(async element => {
    const navModule = '/frontend/studio-nav.ts', { SETTINGS, revealSetting } = await import(navModule) as typeof import('../../frontend/studio-nav');
    const panel = element as HTMLElement & { go: (section: string) => void; updateComplete: Promise<unknown> }, missing: string[] = [];
    for (const [section, labels] of Object.entries(SETTINGS)) {
      panel.go(section); await panel.updateComplete;
      // The scenes have an editor of their own, which comes a moment later and opens on what is said here.
      if (section === 'scenes') continue;
      for (const label of labels) if (!revealSetting(panel.shadowRoot!.querySelector('.form-panel')!, label)) missing.push(`${section}: ${label}`);
    }
    return missing;
  });
  expect(missed).toEqual([]);
  const search = studio.getByRole('searchbox', { name: 'Rechercher un réglage' });
  await studio.locator('nav.rail').getByRole('button', { name: 'Maison' }).click();
  await search.fill('opacite');
  await studio.getByRole('button', { name: /Opacité des marqueurs/ }).click();
  await expect(studio.getByRole('heading', { name: 'Personnes', exact: true })).toBeVisible();
  await expect(studio.getByLabel('Opacité des marqueurs')).toBeFocused();
  await studio.locator('nav.rail').getByRole('button', { name: 'Maison' }).click();
  await search.fill('zzz');
  await expect(studio.getByText('Aucun réglage ne correspond.')).toBeVisible();
  await search.press('Escape');
  await expect(studio.locator('.lines.todo')).toBeVisible();
});

test('the first page says what is left to do and what the house holds, one word away from each', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { project: { interface: { version: 2, screens } } });
  const line = (name: string) => studio.locator('button.line').filter({ hasText: name });
  await expect(studio.locator('.todo')).toContainText(/\d+ équipements à ranger/);
  await expect(line('Appareils suivis')).toContainText('4');
  await expect(line('Écrans réglés')).toContainText('1');
  await expect(line('Style')).toContainText('Nuit bleue');
  await studio.locator('.todo').getByRole('button', { name: 'Ranger' }).click();
  await expect(studio.getByRole('heading', { name: 'Équipements', exact: true })).toBeVisible();
  // The address follows the section, so a reload or a shared link comes back to it.
  expect(new URL(page.url()).searchParams.get('section')).toBe('devices');
});

test('the real Nexus stands beside the settings: it follows them at once, and nothing in it answers or commands', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // This screen was given a look of its own, from the dashboard.
  await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ accent: '#ff7d9c' })));
  const studio = await openStudio(page, { query: '&section=content', project: { appearance: { preset: 'glass-blue', planStyle: 'hologram' } } }), nexus = studio.locator('.nexus mp-nexus-view-v2');
  await expect(nexus.locator('.hclock')).toBeVisible();
  expect(await nexus.evaluate(e => (e as HTMLElement).inert)).toBe(true);
  await studio.getByLabel('Horloge').uncheck();
  await expect(nexus.locator('.hclock')).toHaveCount(0);
  await studio.getByRole('button', { name: 'Annuler la dernière modification' }).click();
  await expect(nexus.locator('.hclock')).toBeVisible();
  const accent = () => nexus.evaluate(e => getComputedStyle(e).getPropertyValue('--mp-accent').trim());
  expect(await accent()).not.toBe('#ff7d9c');
  await studio.locator('nav.rail').getByRole('button', { name: 'Apparence' }).click();
  await studio.getByRole('button', { name: 'Désert', exact: true }).click();
  await expect.poll(accent).toBe(await studio.evaluate(e => (e as unknown as { response: { project: ProjectConfig } }).response.project.appearance.accent));
  // Taken for the whole house, then forgotten here once saved.
  await studio.getByRole('button', { name: 'Les prendre pour toute la maison' }).click();
  await expect.poll(accent).toBe('#ff7d9c');
  expect(await page.evaluate(() => localStorage.getItem('mp-nexus.appearance'))).toContain('ff7d9c');
  await studio.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(studio.locator('.save-note')).toBeVisible();
  expect(await page.evaluate(() => window.studioTest.saved.at(-1)!.appearance.accent)).toBe('#ff7d9c');
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mp-nexus.appearance') ?? '{}')))).toEqual([]);
});

test('another way for the house to appear plays at once beside the settings', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { query: '&section=hologram', lit: true, project: { appearance: { preset: 'glass-blue', planStyle: 'hologram' }, interface: { version: 2 } } });
  const scene = () => studio.locator('.nexus mp-spatial-viewer').first().evaluate(el => { const { scene } = el as unknown as { scene?: { arrival: string; formed: number; arriving: boolean } }; return scene && { arrival: scene.arrival, formed: scene.formed, arriving: scene.arriving }; });
  await expect.poll(scene, { timeout: 30_000 }).toEqual({ arrival: 'stars', formed: 1, arriving: false });
  await studio.getByRole('group', { name: 'Apparition de la maison' }).getByRole('button', { name: 'Balayage' }).click();
  await expect.poll(async () => (await scene())?.arriving).toBe(true);
  await expect.poll(scene, { timeout: 30_000 }).toEqual({ arrival: 'sweep', formed: 1, arriving: false });
});

test('the 3D house, the night photo and a hidden device are set here and saved with the house', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { query: '&section=hologram' });
  await studio.getByLabel('Maison en hologramme').check();
  await studio.getByRole('group', { name: 'Apparition de la maison' }).getByRole('button', { name: 'Levée' }).click();
  await studio.getByRole('button', { name: 'Néon' }).click();
  await studio.getByLabel('Intensité des halos').fill('140');
  await expect(studio.getByLabel('Régler en touchant la pièce')).not.toBeChecked(); await studio.getByLabel('Régler en touchant la pièce').check();
  await studio.getByLabel('Buanderie').uncheck();
  await studio.getByRole('button', { name: 'À droite', exact: true }).click();
  await studio.locator('.subs').getByRole('button', { name: 'Photo' }).click();
  await studio.getByRole('button', { name: 'Nuit', exact: true }).click();
  await studio.getByRole('button', { name: 'Océan', exact: true }).click();
  await studio.locator('nav.rail').getByRole('button', { name: 'Maison' }).click();
  await studio.locator('.subs').getByRole('button', { name: 'Équipements' }).click();
  const device = studio.locator('[data-device]').first(), key = await device.getAttribute('data-device');
  await device.getByRole('checkbox').uncheck();
  await studio.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(studio.locator('.save-note')).toBeVisible();
  const saved = await page.evaluate(() => window.studioTest.saved.at(-1)!);
  expect(saved.appearance).toMatchObject({ planStyle: 'hologram', houseArrival: 'rise', roomTouch: true, planGlow: 1.4, hiddenLayers: ['laundry'], planNorth: 90, nightWallpaper: 'ocean' });
  expect(Object.keys(saved.appearance.planColors!).length).toBeGreaterThan(3);
  expect(saved.overrides[key!]).toMatchObject({ hidden: true });
});

test('presence is previewed on the plan as it is edited, for the whole home', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // This browser hides the devices on its own plan: the preview still shows what the home gets.
  await page.addInitScript(() => localStorage.setItem('mp-glass.plan-nearby', '0'));
  const studio = await openStudio(page, { project: { interface: { version: 2, screens } }, query: '&section=presence' });
  const preview = studio.locator('.preview'), markers = preview.locator('.beacon');
  await expect(markers).toHaveCount(3);
  await expect(preview.locator('.rail')).toBeHidden();
  await studio.getByText('Types d’appareils', { exact: true }).click();
  await studio.getByLabel('Clés', { exact: true }).uncheck();
  await expect(markers).toHaveCount(2);
  await expect(preview).toContainText('Téléphone');
  await studio.getByText('Confidentialité', { exact: true }).click();
  await studio.getByLabel('Afficher les identités').uncheck();
  await expect(preview).not.toContainText('Téléphone');
  await studio.getByRole('button', { name: 'Annuler la dernière modification' }).click();
  await studio.getByRole('button', { name: 'Annuler la dernière modification' }).click();
  await expect(markers).toHaveCount(3);
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true });
  for (const [width, height] of [[390, 844], [320, 640]] as const) test(`on a phone of ${width} px the house stays above its settings and the domains under the thumb`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const studio = await openStudio(page), rail = studio.locator('nav.rail');
    await inside(page, rail);
    await rail.getByRole('button', { name: 'Apparence' }).tap();
    await studio.locator('.subs').getByRole('button', { name: 'Photo' }).tap();
    await expect(studio.getByRole('heading', { name: 'Arrière-plan' })).toBeVisible();
    await inside(page, studio.locator('.preview'));
    await studio.locator('.form-panel').evaluate(e => e.scrollTo(0, 600));
    await inside(page, rail);
    await inside(page, studio.getByRole('button', { name: 'Enregistrer', exact: true }));
    await rail.getByRole('button', { name: 'Maison' }).tap();
    await studio.getByRole('searchbox').fill('horloge');
    await studio.locator('.found-list button').first().tap();
    await expect(studio.getByLabel('Horloge')).toBeFocused();
    await studio.getByLabel('Horloge').tap();
    await expect(studio.getByLabel('Horloge')).not.toBeChecked();
    expect(await overflow(page)).toBeLessThanOrEqual(1);
  });
});

test('the Studio follows the room Home Assistant leaves it, beside its sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const studio = await openStudio(page);
  await expect(studio).toHaveAttribute('size', 'desktop');
  await studio.evaluate(element => { element.style.width = '1024px'; element.style.marginLeft = '256px'; });
  await expect(studio).toHaveAttribute('size', 'tablet');
  for (const section of ['Maison', 'Plan 3D', 'Apparence', 'Écrans', 'Personnes', 'Scènes', 'Assistants']) {
    await studio.locator('nav.rail').getByRole('button', { name: section, exact: true }).click();
    expect(await overflow(page), section).toBeLessThanOrEqual(1);
  }
});
