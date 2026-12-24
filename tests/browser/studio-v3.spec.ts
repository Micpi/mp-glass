import { test, expect, type Locator, type Page } from '@playwright/test';
import { openStudio } from './studio-fixture';

const screens = { screen_tv: { name: 'Télévision', style: 'original' as const, presence: { identities: false } } };
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const inside = async (page: Page, locator: Locator) => {
  const box = (await locator.boundingBox())!, { width, height } = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(height);
};
const expert = (page: Page) => page.addInitScript(() => localStorage.setItem('mp-glass.studio.expert:test', '1'));

for (const [name, width, height] of [['wide', 1920, 1080], ['desktop', 1440, 900], ['laptop', 1280, 720], ['tablet', 1024, 768], ['portrait', 820, 1180], ['phone', 390, 844], ['small phone', 320, 640]] as const) {
  test(`the bar keeps every action on a ${name}, with a draft and unsaved edits`, async ({ page }) => {
    await expert(page);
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
    await inside(page, studio.locator('.more-menu'));
    await expect(studio.getByRole('button', { name: 'Exporter' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(studio.getByRole('button', { name: 'Exporter' })).toBeHidden();
    expect(await overflow(page)).toBeLessThanOrEqual(1);
  });
}

test('the search reaches every setting it knows, under the words its section shows', async ({ page }) => {
  await expert(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { project: { interface: { version: 2, screens } } });
  await expect(studio.getByRole('heading', { name: 'Vue d’ensemble' })).toBeVisible();
  const missed = await studio.evaluate(async element => {
    const navModule = '/frontend/studio-nav.ts', { SETTINGS, revealSetting } = await import(navModule) as typeof import('../../frontend/studio-nav');
    const panel = element as HTMLElement & { go: (section: string) => void; updateComplete: Promise<unknown> }, missing: string[] = [];
    for (const [section, labels] of Object.entries(SETTINGS)) {
      panel.go(section); await panel.updateComplete;
      for (const label of labels) if (!revealSetting(panel.shadowRoot!.querySelector('.form-panel')!, label)) missing.push(`${section}: ${label}`);
    }
    return missing;
  });
  expect(missed).toEqual([]);
  const search = studio.getByRole('searchbox', { name: 'Rechercher un réglage' });
  await search.fill('opacite');
  await studio.getByRole('button', { name: /Opacité des marqueurs/ }).click();
  await expect(studio.getByRole('heading', { name: 'Présence et localisation' })).toBeVisible();
  await expect(studio.getByLabel('Opacité des marqueurs')).toBeFocused();
  await search.fill('zzz');
  await expect(studio.getByText('Aucun réglage ne correspond.')).toBeVisible();
  await search.press('Escape');
  await expect(studio.locator('.rail').getByRole('button', { name: 'Identité' })).toBeVisible();
});

test('the overview says what each domain holds and opens what is left to do', async ({ page }) => {
  await expert(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { project: { interface: { version: 2, screens } } });
  const card = (id: string) => studio.locator(`.domain-card[data-domain=${id}]`);
  await expect(studio.locator('.domain-card')).toHaveCount(5);
  await expect(card('home')).toContainText(/\d+ équipements à ranger/);
  await expect(card('people')).toContainText('4 appareils suivis');
  await expect(card('screens')).toContainText('MP Nexus v2 · 1 profil d’écran');
  await expect(card('look')).toContainText('Glass Blue');
  await card('home').click();
  await expect(studio.getByRole('heading', { name: 'Équipements', exact: true })).toBeVisible();
  // The address follows the section, so a reload or a shared link comes back to it; the essential depth forgets it.
  expect(new URL(page.url()).searchParams.get('section')).toBe('devices');
  await studio.getByRole('button', { name: 'Mode essentiel' }).click();
  expect(new URL(page.url()).searchParams.has('section')).toBe(false);
  await expect(studio.locator('.steps')).toBeVisible();
  await studio.locator('.everything .domain-card[data-domain=people]').click();
  await expect(studio.getByRole('heading', { name: 'Présence et localisation' })).toBeVisible();
});

test('presence is previewed on the plan as it is edited, for the home and for the screen in hand', async ({ page }) => {
  await expert(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  // This browser hides the devices on its own plan: the preview still shows what the home gets.
  await page.addInitScript(() => localStorage.setItem('mp-glass.plan-nearby', '0'));
  const studio = await openStudio(page, { project: { interface: { version: 2, screens } }, query: '&section=presence' });
  const preview = studio.locator('.preview'), markers = preview.locator('.beacon');
  await expect(markers).toHaveCount(3);
  await expect(preview.locator('.rail')).toBeHidden();
  await studio.getByLabel('Clés', { exact: true }).uncheck();
  await expect(markers).toHaveCount(2);
  await expect(preview).toContainText('Téléphone');
  await studio.getByLabel('Identités sur Télévision').focus();
  await expect(preview.locator('.hp-caption')).toContainText('Télévision');
  await expect(preview).not.toContainText('Téléphone');
  await studio.getByRole('button', { name: 'Annuler la dernière modification' }).click();
  await expect(markers).toHaveCount(3);
});

test('on a phone the domains stay at hand and the preview opens above the settings', async ({ page }) => {
  await expert(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const studio = await openStudio(page), rail = studio.locator('.rail');
  await inside(page, rail);
  await rail.getByRole('button', { name: 'Apparence' }).click();
  await rail.getByRole('button', { name: 'Arrière-plan' }).click();
  await expect(studio.getByRole('heading', { name: 'Arrière-plan' })).toBeVisible();
  await page.mouse.wheel(0, 600);
  await inside(page, rail);
  await inside(page, studio.getByRole('button', { name: 'Enregistrer', exact: true }));
  await rail.getByRole('button', { name: 'Style & matière' }).click();
  await expect(studio.locator('.preview')).toHaveCount(0);
  await studio.getByRole('button', { name: 'Voir l’aperçu' }).click();
  await inside(page, studio.locator('.preview'));
  await studio.getByRole('button', { name: 'Masquer l’aperçu' }).click();
  await rail.getByRole('button', { name: 'Vue d’ensemble' }).click();
  await studio.getByRole('searchbox').fill('horloge');
  await studio.locator('.found-list button').first().click();
  await expect(studio.getByLabel('Horloge')).toBeFocused();
  await studio.getByLabel('Autres actions').click();
  await studio.getByRole('button', { name: 'Mode essentiel' }).click();
  await expect(rail).toHaveCount(0);
  await expect(studio.locator('.steps')).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(1);
});

test('the Studio follows the room Home Assistant leaves it, beside its sidebar', async ({ page }) => {
  await expert(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  const studio = await openStudio(page);
  await expect(studio).toHaveAttribute('size', 'desktop');
  await studio.evaluate(element => { element.style.width = '1024px'; element.style.marginLeft = '256px'; });
  await expect(studio).toHaveAttribute('size', 'tablet');
  for (const section of ['Maison', 'Occupants', 'Écrans', 'Apparence', 'Fonctionnalités']) {
    await studio.locator('.rail').getByRole('button', { name: section, exact: true }).click();
    expect(await overflow(page), section).toBeLessThanOrEqual(1);
  }
});
