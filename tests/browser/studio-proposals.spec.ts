import { expect, test, type Page } from '@playwright/test';
import type { ProjectConfig } from '../../shared/models';
import { openStudio } from './studio-fixture';

const furnish = (page: Page) => page.evaluate(() => window.studioTest.propose!('Meubler le salon', p => {
  const room = p.spatial!.floors[0]!.rooms[0]!; room.furniture = [{ id: 'canape', kind: 'sofa', at: [2.5, .6], width: 2.2 }, { id: 'table', kind: 'coffee_table', at: [2.5, 1.7] }, { id: 'plante', kind: 'plant', at: [.5, 3.4] }]; room.name = 'Grand salon';
  p.appearance.accent = '#f2b66d'; p.appearance.wallpaper = 'dunes'; p.appearance.glassBlur = 12;
}, 'Un canapé face à la baie, et des couleurs plus chaudes comme demandé.'));
const house = (page: Page) => page.evaluate(() => window.studioTest.project!()), answers = (page: Page) => page.evaluate(() => window.studioTest.answers!);
const settled = async (page: Page) => { await expect.poll(() => page.locator('.preview mp-spatial-viewer').evaluate(el => !!(el as unknown as { scene?: unknown }).scene)).toBe(true); await page.waitForTimeout(900); };
const v2 = { interface: { version: 2 as const }, appearance: { preset: 'glass-blue' as const, planStyle: 'hologram' as const, houseDrawing: false } };

test('a proposal arrives, is seen before and after, accepted, then taken back without what was changed since', async ({ page }) => {
  test.slow(); // The whole life of a proposal, with several plans drawn on the way.
  await page.setViewportSize({ width: 1440, height: 900 }); const studio = await openStudio(page, { project: v2 }), before = await house(page);
  await expect(studio.getByText('proposition à regarder')).toHaveCount(0); await furnish(page);
  await expect(studio.locator('.rail .dot')).toBeVisible(); await studio.locator('.todo .line', { hasText: '1 proposition à regarder' }).getByRole('button').click();
  await expect(studio.getByRole('heading', { name: 'Meubler le salon' })).toBeVisible(); await expect(studio.getByText('Un canapé face à la baie')).toBeVisible();
  const level = studio.getByRole('group', { name: 'Rez-de-chaussée' }); await expect(level).toContainText('s’appellera « Grand salon »'); await expect(level).toContainText('3 meubles en plus'); await expect(studio.getByText('Changé aussi')).toHaveCount(0);
  const viewer = studio.locator('.preview mp-spatial-viewer'), name = () => viewer.evaluate(el => (el as unknown as { plan: { floors: { rooms: { name: string }[] }[] } }).plan.floors[0]!.rooms[0]!.name);
  await settled(page); expect(await name()).toBe('Grand salon'); await page.screenshot({ path: test.info().outputPath('after.png') });
  await studio.getByRole('button', { name: 'Maintenant' }).click(); await expect.poll(name).toBe('Salon'); await settled(page); await page.screenshot({ path: test.info().outputPath('before.png') });
  await studio.getByRole('button', { name: 'Avec ce changement' }).click(); await studio.getByRole('group', { name: 'Apparence' }).getByRole('button', { name: 'Apparence' }).click();
  await expect(studio.locator('.nexus mp-nexus-view-v2')).toBeVisible(); await page.waitForTimeout(900); await page.screenshot({ path: test.info().outputPath('look.png') });
  // Looking changes nothing.
  expect(await house(page)).toEqual(before); expect(await answers(page)).toEqual([]);
  await studio.getByRole('button', { name: 'Accepter', exact: true }).click(); await expect(studio.getByText('Acceptée')).toBeVisible(); await expect(studio.getByText('Aucune proposition n’attend.')).toBeVisible();
  let now = await house(page); expect([now.spatial!.floors[0]!.rooms[0]!.name, now.appearance.accent, now.appearance.wallpaper]).toEqual(['Grand salon', '#f2b66d', 'dunes']);
  await page.screenshot({ path: test.info().outputPath('list.png') });
  await studio.locator('.subs').getByRole('button', { name: 'Identité' }).click(); await studio.getByLabel('Nom de la maison').fill('Mas des Pins'); await studio.getByRole('button', { name: 'Enregistrer', exact: true }).click(); await expect.poll(async () => (await house(page)).project.name).toBe('Mas des Pins');
  await studio.locator('.subs').getByRole('button', { name: 'Propositions' }).click(); await studio.getByRole('button', { name: /^Revenir à avant/ }).click(); await studio.locator('.decide').getByRole('button', { name: 'Revenir à avant' }).click(); await expect(studio.getByText('Annulée')).toBeVisible();
  now = await house(page); expect(now.project.name).toBe('Mas des Pins'); expect(now.spatial).toEqual(before.spatial); expect(now.appearance.accent).not.toBe('#f2b66d');
});

test('a part alone is kept, and the edits in progress are saved on their own first', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); const studio = await openStudio(page, { project: v2, query: '&section=identity' }); await furnish(page);
  await studio.getByLabel('Nom de la maison').fill('Villa'); await studio.locator('.subs').getByRole('button', { name: 'Propositions' }).click(); await studio.getByRole('button', { name: /Meubler le salon/ }).click();
  await studio.getByRole('group', { name: 'Apparence' }).getByRole('checkbox').uncheck(); await studio.getByRole('button', { name: 'Accepter ce qui est coché' }).click(); await expect(studio.getByText('Acceptée')).toBeVisible();
  const now = await house(page); expect([now.project.name, now.spatial!.floors[0]!.rooms[0]!.name]).toEqual(['Villa', 'Grand salon']); expect(now.appearance.accent).not.toBe('#f2b66d');
  expect((await page.evaluate(() => window.studioTest.saved)).at(-1)!.spatial!.floors[0]!.rooms[0]!.name).toBe('Salon');
});

test('a house changed elsewhere meanwhile is shown again before deciding', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); const studio = await openStudio(page, { project: v2, query: '&section=proposals' }); await furnish(page); await studio.getByRole('button', { name: /Meubler le salon/ }).click();
  await page.evaluate(() => { const other = window.studioTest.project!(); other.spatial!.floors[0]!.rooms[0]!.name = 'Séjour ouvert'; window.studioTest.conflict = other; });
  await studio.getByRole('button', { name: 'Accepter', exact: true }).click(); await expect(studio.getByRole('alert')).toContainText('La maison vient de changer ailleurs');
  await expect(studio.getByRole('group', { name: 'Rez-de-chaussée' })).toContainText('Changé aussi dans la maison depuis'); expect((await house(page)).spatial!.floors[0]!.rooms[0]!.name).toBe('Séjour ouvert');
  await studio.getByRole('button', { name: 'Accepter', exact: true }).click(); await expect(studio.getByText('Acceptée')).toBeVisible(); expect((await house(page)).spatial!.floors[0]!.rooms[0]!.name).toBe('Grand salon');
});

for (const [size, width, height] of [['phone', 390, 844], ['small phone', 320, 568], ['upright tablet', 820, 1180], ['tablet', 1024, 768], ['wide', 3440, 1440]] as const) test.describe(size, () => {
  test.use({ viewport: { width, height }, hasTouch: true });
  test(`a proposal is answered with a finger on a ${size}`, async ({ page }) => {
    const studio = await openStudio(page, { project: v2, query: '&section=proposals' }); await expect(studio.getByText('Aucune proposition n’attend.')).toBeVisible(); await furnish(page);
    await studio.getByRole('button', { name: /Meubler le salon/ }).tap(); await settled(page); const accept = studio.getByRole('button', { name: 'Accepter', exact: true }); await expect(accept).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: test.info().outputPath('proposal.png') }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1); expect(await studio.locator('.form-panel').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    // The page that is open shows its whole name.
    expect(await studio.locator('.subs').evaluate(el => el.querySelector('.active')!.getBoundingClientRect().right - el.getBoundingClientRect().right)).toBeLessThanOrEqual(1);
    await studio.getByRole('button', { name: 'Refuser' }).tap(); await studio.getByLabel('Un mot pour Claude (facultatif)').fill('Pas de plante'); await expect(studio.getByRole('button', { name: 'Refuser' })).toBeInViewport({ ratio: 1 }); await studio.getByRole('button', { name: 'Refuser' }).tap();
    await expect(studio.getByText('Refusée')).toBeVisible(); expect((await answers(page)).map(a => [a.type, a.note])).toEqual([['mp_glass/proposals/refuse', 'Pas de plante']]); expect((await house(page) as ProjectConfig).appearance.accent).toBeUndefined();
  });
});
