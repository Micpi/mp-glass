import { expect, test, type Page } from '@playwright/test';

const requests = (page: Page) => page.evaluate(() => (window as unknown as { demo: { habitRequests: Record<string, unknown>[] } }).demo.habitRequests);
const card = (page: Page) => page.locator('mp-nexus-view-v2 .habit');

for (const [name, width, height, url] of [['desktop', 1440, 900, '/?spatial&v2&habits'], ['phone', 390, 844, '/?spatial&v2&habits'], ['three floors', 1280, 800, '/?spatial&v2&floors&habits']] as const) {
  test(`a habit becomes a scene that runs by itself, ${name}`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width, height }); await page.goto(url);
    await expect(card(page)).toContainText('en semaine, vers 19:00, vous réglez les lumières à 40 %');
    for (const button of await card(page).getByRole('button').all()) { const box = (await button.boundingBox())!; expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width); }
    await card(page).getByRole('button', { name: 'La lancer en semaine' }).click();
    await expect(card(page)).toContainText('Elle se lancera seule');
    await expect.poll(async () => (await requests(page)).length).toBe(2);
    const [created, answered] = await requests(page) as [{ automation: { conditions: unknown; actions: { target: { entity_id: string } }[] } }, Record<string, unknown>];
    expect(created.automation.conditions).toEqual([{ condition: 'time', weekday: ['mon', 'tue', 'wed', 'thu', 'fri'] }]);
    expect(created.automation.actions[0]!.target.entity_id).toMatch(/^scene\./);
    expect(answered).toEqual({ type: 'mp_glass/habits/answer', habit: 'demo', reply: 'routine' });
    expect(errors).toEqual([]);
  });
}

test('no thanks closes the card and creates nothing', async ({ page }) => {
  await page.goto('/?spatial&v2&habits');
  await card(page).getByRole('button', { name: 'Non merci' }).click();
  await expect(card(page)).toHaveCount(0);
  expect(await requests(page)).toEqual([{ type: 'mp_glass/habits/answer', habit: 'demo', reply: 'no' }]);
});

test('without a habit, the home page says nothing', async ({ page }) => {
  await page.goto('/?spatial&v2');
  await expect(page.locator('mp-nexus-view-v2 .shead, mp-nexus-view-v2 .main').first()).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});

test('the routines page switches it off and erases the notes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await page.goto('/?spatial&v2&habits');
  await expect(card(page)).toBeVisible();
  await page.evaluate(() => { const view = document.querySelector('mp-nexus-view-v2') as unknown as { sub: unknown }; view.sub = { type: 'routines', id: '' }; });
  const toggle = page.getByRole('switch', { name: 'Proposer des ambiances d’après nos habitudes' });
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Effacer ce qui a été noté' }).click();
  await page.getByRole('button', { name: 'Confirmer l’effacement' }).click();
  await expect(page.getByText('Les notes sont effacées.').first()).toBeVisible();
  await toggle.click(); await expect(toggle).toHaveAttribute('aria-checked', 'false');
  expect((await requests(page)).map(r => r.type)).toEqual(['mp_glass/habits/forget', 'mp_glass/habits/enable']);
});
