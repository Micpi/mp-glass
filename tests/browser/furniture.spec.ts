import { expect, test } from '@playwright/test';

test('a piece of furniture is added, placed, turned and removed in the Studio', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1050 }); await page.goto('/?spatial&studio');
  const editor = page.locator('mp-spatial-editor'), tab = page.getByRole('tablist', { name: 'Éléments de la pièce' }).getByRole('tab', { name: /^Mobilier/ });
  await tab.click();
  const furniture = editor.getByRole('region', { name: 'Mobilier de la pièce' }), sofa = furniture.getByRole('group', { name: 'Canapé' }), angle = sofa.getByRole('spinbutton', { name: 'Orientation (°)' });
  await expect(sofa).toHaveCount(0);
  await furniture.getByRole('combobox', { name: 'Ajouter un meuble' }).selectOption('sofa');
  // It stands in the middle of the room, and the plan waits for the place chosen.
  await expect(sofa).toHaveCount(1); await expect(tab).toHaveText(/Mobilier\s*1/); await expect(editor.locator('mp-spatial-viewer .picking')).toHaveText(/l’endroit de « Salon » où placer « Canapé »/);
  await angle.fill('90'); await angle.press('Tab'); await expect(angle).toHaveValue('90');
  await page.waitForTimeout(900); await page.screenshot({ path: test.info().outputPath('mobilier.png') });
  await furniture.getByRole('button', { name: 'Supprimer Canapé' }).click();
  await expect(sofa).toHaveCount(0); await expect(editor.locator('mp-spatial-viewer .picking')).toHaveCount(0);
});
