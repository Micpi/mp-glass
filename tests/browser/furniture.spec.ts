import { expect, test } from '@playwright/test';
import { back, openPart, openRoom } from './plan-page';

test('a piece of furniture is added, placed, turned and removed in the Studio', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1050 }); await page.goto('/?spatial&studio');
  const editor = page.locator('mp-spatial-editor'), line = page.getByRole('group', { name: 'Éléments de la pièce' }).getByRole('button', { name: /^Meubles/ });
  await openRoom(page, 'Salon'); await expect(line).toContainText('aucun'); await openPart(page, /^Meubles/);
  const furniture = editor.locator('.panel'), sofa = furniture.getByRole('group', { name: 'Canapé' }), angle = sofa.getByRole('spinbutton', { name: 'Orientation (°)' });
  await expect(sofa).toHaveCount(0);
  await furniture.getByRole('group', { name: 'Ajouter un meuble' }).getByRole('button', { name: 'Canapé', exact: true }).click();
  // It stands in the middle of the room, and the plan waits for the place chosen.
  await expect(sofa).toHaveCount(1); await expect(editor.locator('mp-spatial-viewer .picking')).toHaveText(/l’endroit de « Salon » où placer « Canapé »/);
  await angle.fill('90'); await angle.press('Tab'); await expect(angle).toHaveValue('90');
  await page.waitForTimeout(900); await page.screenshot({ path: test.info().outputPath('mobilier.png') });
  await back(page); await expect(line).toContainText('Canapé'); await expect(line).toContainText('1'); await openPart(page, /^Meubles/); await furniture.getByRole('button', { name: /^Canapé/ }).first().click();
  await furniture.getByRole('button', { name: 'Supprimer Canapé' }).click();
  await expect(sofa).toHaveCount(0); await expect(editor.locator('mp-spatial-viewer .picking:not(.arrange)')).toHaveCount(0);
});
