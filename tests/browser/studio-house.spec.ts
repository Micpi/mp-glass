import { expect, test, type Page } from '@playwright/test';
import { openStudio } from './studio-fixture';

/** The pages of the house: screens, people, guests, scenes, voice. */
const screens = { screen_wall: { name: 'Tablette du salon', style: 'immersion' as const, roomId: 'living' }, screen_tv: { name: 'Télévision', style: 'activite' as const, tv: true } };
const project = { appearance: { preset: 'glass-blue' as const, planStyle: 'hologram' as const, houseDrawing: false }, interface: { version: 2 as const, screens } };
const shot = (page: Page, name: string) => page.screenshot({ path: test.info().outputPath(`${name}.png`) });
const fits = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  expect(await page.locator('mp-glass-settings .form-panel').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
};
const nexus = <T>(page: Page, read: (view: { room: string; layer: string; hass: { states: Record<string, { state: string; attributes: Record<string, unknown> }> } }) => T) => page.locator('mp-glass-settings .nexus mp-nexus-view-v2').evaluate(read as never) as Promise<T>;

test('a screen that is opened shows beside as it will be, and its choices are saved together with the voice', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { project: { ...project, interface: { ...project.interface, voice: { speak: 'device' } } }, query: '&section=interface' }), wall = studio.locator('[data-profile=screen_wall]'), tv = studio.locator('[data-profile=screen_tv]');
  await wall.locator('summary').click();
  // Even with the hologram, a screen given a room starts in it.
  await expect.poll(() => nexus(page, v => v.room)).toBe('living');
  await tv.locator('summary').click(); await expect(wall.locator('.controls')).toHaveCount(0);
  await expect.poll(() => nexus(page, v => [v.room, v.layer].join())).toBe(',media');
  await tv.getByLabel('Présence sur Télévision').uncheck(); await expect(tv.getByLabel('Identités sur Télévision')).toHaveCount(0);
  await tv.getByLabel('Nom de l’écran').fill('Grand écran'); await tv.getByLabel('Nom de l’écran').press('Tab'); await expect(tv.locator('summary')).toContainText('Grand écran');
  await tv.getByRole('button', { name: 'Utiliser sur cet écran' }).click(); await expect(tv).toContainText('C’est l’écran que vous regardez');
  await studio.getByRole('button', { name: 'Enregistrer', exact: true }).click(); await expect(studio.locator('.save-note')).toBeVisible();
  expect(await page.evaluate(() => window.studioTest.saved.at(-1)!.interface)).toEqual({ version: 2, voice: { speak: 'device' }, screens: { ...screens, screen_tv: { ...screens.screen_tv, name: 'Grand écran', presence: { show: false } } } });
});

test('the voice of the house, its personality and what Nexus knows are set on one page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { project, query: '&section=voice' }), voice = studio.getByLabel('Voix de la maison', { exact: true });
  await studio.getByRole('button', { name: 'Majordome' }).click(); await expect(studio.getByRole('button', { name: 'Majordome' })).toHaveAttribute('aria-pressed', 'true');
  await studio.getByLabel('Ajouter un fait').fill('Le salon, c’est le séjour'); await studio.getByLabel('Sujet').selectOption('pieces'); await studio.getByRole('button', { name: 'Retenir' }).click();
  const fact = studio.locator('.topic .line', { hasText: 'Le salon, c’est le séjour' }); await expect(fact).toBeVisible(); await expect(studio.getByLabel('Ajouter un fait')).toHaveValue('');
  await shot(page, 'voice'); await fact.getByRole('button').click(); await expect(fact).toHaveCount(0);
  await voice.selectOption('off'); await expect(studio.getByRole('button', { name: 'Écouter la voix' })).toHaveCount(0);
  await studio.getByRole('button', { name: 'Enregistrer', exact: true }).click(); await expect(studio.locator('.save-note')).toBeVisible();
  expect(await page.evaluate(() => window.studioTest.saved.at(-1)!.interface)).toEqual({ version: 2, screens, voice: { speak: 'off' } });
  await voice.selectOption(''); await studio.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.studioTest.saved.at(-1)!.interface)).toEqual({ version: 2, screens });
});

test('a scene is made in the page, seen on the house, saved, and nothing is commanded', async ({ page }) => {
  test.slow(); await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { project, lit: true, query: '&section=scenes' }), editor = studio.locator('mp-nexus-scenes'), live = () => page.evaluate(() => JSON.stringify((window as unknown as { demo: { hass: { states: Record<string, { state: string; attributes: object }> } } }).demo.hass.states['light.circuit_0']!.attributes));
  const before = await live(); await expect(editor.locator('dialog')).toHaveCount(0);
  await editor.getByRole('button', { name: 'Créer une scène' }).click(); await editor.getByLabel('Nom de la scène').fill('Lecture du soir'); await shot(page, 'scene-1'); await editor.getByRole('button', { name: 'Suivant', exact: true }).click();
  await editor.getByRole('checkbox', { name: /Salon · Suspension/ }).check(); await shot(page, 'scene-2'); await editor.getByRole('button', { name: 'Suivant', exact: true }).click();
  await editor.getByRole('combobox', { name: 'État souhaité' }).selectOption('on'); await editor.getByRole('spinbutton', { name: 'Luminosité (%)' }).fill('12'); await expect.poll(() => nexus(page, v => Object.values(v.hass.states).some(s => s.attributes.brightness === 31))).toBe(true);
  await page.waitForTimeout(900); await shot(page, 'scene-3'); await editor.getByRole('button', { name: /^Enregistrer/ }).click();
  await expect(editor.locator('.scene', { hasText: 'Lecture du soir' })).toBeVisible(); expect(await live()).toBe(before); await page.waitForTimeout(900); await shot(page, 'scene-4');
  // Another page and back: the scene is still there.
  await studio.locator('.rail').getByRole('button', { name: 'Écrans' }).click(); await studio.locator('.rail').getByRole('button', { name: 'Scènes' }).click(); await expect(editor.locator('.scene', { hasText: 'Lecture du soir' })).toBeVisible();
});

test('a guest is invited, handed a code once, then stopped', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1440, height: 900 });
  const studio = await openStudio(page, { project, query: '&section=guests' }), marie = studio.locator('[data-guest]', { hasText: 'Marie' });
  await studio.getByRole('button', { name: 'Inviter quelqu’un' }).click(); await expect(studio.getByRole('button', { name: 'Créer et inviter' })).toBeDisabled();
  await studio.getByLabel('Prénom ou nom').fill('Sophie'); await shot(page, 'guest-form'); await studio.getByLabel('Ce que la personne peut faire').selectOption('user'); await expect(studio.getByText('pourra tout commander')).toBeVisible();
  await studio.getByRole('button', { name: 'Créer et inviter' }).click(); await expect(studio.locator('img.qr')).toBeVisible(); await shot(page, 'guest-code');
  // Shown once: leaving the page forgets it.
  await studio.locator('.rail').getByRole('button', { name: 'Écrans' }).click(); await studio.locator('.rail').getByRole('button', { name: 'Personnes' }).click(); await studio.locator('.subs').getByRole('button', { name: 'Invités' }).click(); await expect(studio.locator('img.qr')).toHaveCount(0); await expect(studio.locator('[data-guest]', { hasText: 'Sophie' })).toBeVisible();
  await marie.locator('summary').click(); await marie.getByRole('button', { name: 'Arrêter l’accès' }).click(); await expect(marie).toContainText('Accès terminé');
});

for (const [size, width, height] of [['phone', 390, 844], ['small phone', 320, 568], ['upright tablet', 820, 1180], ['tablet', 1024, 768], ['wide', 3440, 1440]] as const) test.describe(size, () => {
  test.use({ viewport: { width, height }, hasTouch: true });
  test(`every page of the house is reached and set with a finger on a ${size}`, async ({ page }) => {
    test.slow(); const studio = await openStudio(page, { project }), rail = studio.locator('nav.rail'), others = rail.locator('.others');
    const to = async (name: string) => { const word = rail.getByRole('button', { name, exact: true }); if (!await word.isVisible()) await others.locator('summary').tap(); await word.tap(); await expect(others.locator('.more-menu')).toBeHidden(); };
    const look = async (name: string) => { await page.waitForTimeout(700); await fits(page); await shot(page, name); };
    await to('Écrans'); await studio.locator('[data-profile=screen_wall] summary').tap(); await studio.locator('[data-profile=screen_wall] [data-style=maison]').tap(); await expect(studio.locator('[data-profile=screen_wall] summary b')).toHaveText('Maison'); await look('screens');
    if (width < 700) { await others.locator('summary').tap(); const box = (await others.locator('.more-menu').boundingBox())!; expect(box.y).toBeGreaterThan(0); expect(box.y + box.height).toBeLessThanOrEqual(height); expect(box.x + box.width).toBeLessThanOrEqual(width); await shot(page, 'menu'); await others.locator('summary').tap(); }
    await to('Personnes'); await studio.locator('.fold summary').first().tap(); await expect(studio.locator('.fold .controls')).toHaveCount(1); await look('people');
    await studio.locator('.subs').getByRole('button', { name: 'Invités' }).tap(); await studio.getByRole('button', { name: 'Inviter quelqu’un' }).tap(); await studio.getByRole('button', { name: 'Permanent' }).tap(); await expect(studio.getByLabel('Fin de l’accès')).toHaveCount(0); await look('guests');
    await to('Scènes'); const editor = studio.locator('mp-nexus-scenes'); await editor.getByRole('button', { name: 'Créer une scène' }).tap(); await editor.getByLabel('Nom de la scène').fill('Nuit'); await expect(editor.getByRole('button', { name: 'Suivant', exact: true })).toBeInViewport({ ratio: 1 }); await look('scenes');
    await to('Assistants'); await studio.locator('.subs').getByRole('button', { name: 'Voix' }).tap(); await studio.getByRole('button', { name: 'Majordome' }).tap(); await expect(studio.getByRole('button', { name: 'Majordome' })).toHaveAttribute('aria-pressed', 'true'); await look('voice');
  });
});
