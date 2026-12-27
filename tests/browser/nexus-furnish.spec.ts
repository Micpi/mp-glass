import { expect, test, type Page } from '@playwright/test';
import { openRoom } from './plan-page';

type Room = { id: string; name: string; furniture?: { kind: string; at: number[] }[] };
type Editor = HTMLElement & { draft: { floors: { rooms: Room[] }[] } };
const rooms = (page: Page) => page.locator('mp-spatial-editor').evaluate(el => (el as Editor).draft.floors.flatMap(f => f.rooms));
const drawn = (page: Page) => page.locator('mp-spatial-editor mp-spatial-viewer').evaluate(el => (el as unknown as { plan: { floors: { rooms: Room[] }[] } }).plan.floors.flatMap(f => f.rooms).find(r => r.name === 'Salon')!.furniture ?? []);

for (const [name, width, height] of [['a computer', 1440, 1050], ['a phone', 390, 844]] as const) test(`furniture is proposed room by room on ${name}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.goto('/?spatial&studio');
  const editor = page.locator('mp-spatial-editor'), card = editor.getByRole('region', { name: 'Meubles proposés' }), title = card.getByRole('heading'), accept = card.getByRole('button', { name: 'Accepter', exact: true });
  await editor.getByRole('button', { name: 'Proposer des meubles' }).first().click();
  await expect(title).toHaveText('Salon'); await expect(editor.getByRole('button', { name: 'Supprimer le plan' })).toBeHidden();
  await expect(accept).toBeInViewport();
  // The plan shows the proposal; nothing is in the draft before it is accepted.
  const first = await drawn(page); expect(first.map(i => i.kind)).toContain('sofa'); expect((await rooms(page))[0]!.furniture).toBeUndefined();
  await card.getByRole('button', { name: /^Autre disposition/ }).click(); await expect.poll(async () => JSON.stringify(await drawn(page))).not.toBe(JSON.stringify(first));
  await card.getByRole('checkbox', { name: 'Plante' }).uncheck(); await expect.poll(async () => (await drawn(page)).map(i => i.kind)).not.toContain('plant');
  const seen = await drawn(page);
  await accept.click(); await expect(title).toHaveText('Séjour'); expect((await rooms(page))[0]!.furniture).toEqual(seen);
  await card.getByRole('button', { name: 'Refuser' }).click(); await expect(title).toHaveText('Cuisine');
  // Another use changes what is proposed.
  await card.getByRole('combobox', { name: 'Type de pièce' }).selectOption('office'); await expect(card.getByRole('checkbox', { name: 'Table de travail' })).toBeChecked();
  await accept.click(); await expect(title).toHaveText('Chambre');
  await card.getByRole('button', { name: 'Accepter celle-ci et les 3 suivantes' }).click();
  await expect(card).toHaveCount(0); await expect(editor.getByRole('status').filter({ hasText: '6 pièces meublées' })).toBeInViewport();
  const after = await rooms(page); expect(after.filter(r => r.furniture?.length)).toHaveLength(6); expect(after[1]!.furniture).toBeUndefined(); expect(after[2]!.furniture!.map(i => i.kind)).toContain('desk');
  // The room refused can still be furnished on its own.
  await openRoom(page, 'Séjour'); await expect(editor.getByRole('button', { name: 'Proposer des meubles' })).toHaveCount(1);
  await editor.locator('.panel button.back').click(); await openRoom(page, 'Salon'); await expect(editor.getByRole('button', { name: 'Proposer des meubles' })).toHaveCount(0);
});

test('a room whose name says nothing asks what it is for', async ({ page }) => {
  await page.goto('/?spatial&studio');
  const editor = page.locator('mp-spatial-editor'), card = editor.getByRole('region', { name: 'Meubles proposés' });
  await openRoom(page, 'Salon'); await editor.getByRole('textbox', { name: 'Nom de la pièce' }).fill('Léo'); await editor.getByRole('textbox', { name: 'Nom de la pièce' }).press('Tab');
  await editor.getByRole('combobox', { name: 'Pièce Home Assistant' }).selectOption('');
  await editor.getByRole('button', { name: 'Proposer des meubles' }).first().click();
  await expect(card.getByRole('button', { name: 'Accepter', exact: true })).toBeDisabled();
  await card.getByRole('combobox', { name: 'À quoi sert cette pièce ?' }).selectOption('child'); await expect(card.getByRole('checkbox', { name: 'Lit' })).toBeChecked();
  await card.getByRole('button', { name: 'Arrêter' }).click(); await expect(card).toHaveCount(0); expect((await rooms(page))[0]!.furniture).toBeUndefined();
});
