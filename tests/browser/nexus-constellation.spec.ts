import { expect, test, type Page } from '@playwright/test';

type Nexus = HTMLElement & { hass: { callService(domain: string, service: string, data: object): Promise<unknown>; states: Record<string, { entity_id: string; state: string; attributes: Record<string, unknown> }>; entities: Record<string, unknown> }; chooseLayer(id: string): void; requestUpdate(): void; fallAsleep(): void; room: string };
type House = HTMLElement & { anchors(): Map<string, { x: number; y: number }>; scene: { guests: { id: string; home: boolean }[]; formed: number } };
const nexus = (page: Page) => page.locator('mp-nexus-view-v2').first();
const house = (page: Page) => nexus(page).locator('.stage-plan mp-spatial-viewer');
const open = async (page: Page, query = '&floors=uneven') => {
  await page.addInitScript(() => localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram' })));
  await page.goto(`/?spatial&v2${query}`);
  await expect(house(page).locator('.canvas canvas')).toBeVisible({ timeout: 20_000 });
  await expect(house(page)).not.toHaveAttribute('arriving', { timeout: 20_000 });
};
/** Two speakers of one system: the one of the living room plays, the one of the kitchen waits. */
const speakers = (page: Page, platform: string) => nexus(page).evaluate((el, platform) => {
  const view = el as Nexus, { states } = view.hass, heard = ((window as unknown as { heard: string[] }).heard = []) as string[], alone = (id: string, state: string) => ({ ...states[id]!, state, attributes: { ...states[id]!.attributes, group_members: [], supported_features: 524288 } });
  view.hass = { ...view.hass, callService: async (domain, service) => { heard.push(`${domain}.${service}`); }, entities: { ...view.hass.entities, 'media_player.salon_sonos': { platform }, 'media_player.cuisine': { platform } }, states: { ...states, 'media_player.salon_sonos': alone('media_player.salon_sonos', 'playing'), 'media_player.cuisine': alone('media_player.cuisine', 'idle') } };
  view.chooseLayer('media');
}, platform);
const spot = (page: Page, room: string) => house(page).evaluate((el, room) => (el as House).anchors().get(room), room);
const asked = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard);

for (const [name, size] of [['phone', { width: 390, height: 844 }], ['tablet', { width: 820, height: 1180 }]] as const) test.describe(`by touch on a ${name}`, () => {
  test.use({ hasTouch: true, isMobile: true, viewport: size });
  test('the cover carried to another room moves the music there, and a tap opens the room', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page); await speakers(page, 'sonos');
    const cover = nexus(page).locator('mp-nexus-carry .disc[data-key="ground/living"]');
    // The cover is laid on its room at the next picture; before that it stands in the corner of the page.
    await expect(cover).toBeVisible({ timeout: 15_000 }); await expect(cover).toHaveAttribute('style', /translate/);
    const from = (await cover.boundingBox())!, x = from.x + from.width / 2, y = from.y + from.height / 2, to = (await spot(page, 'ground/kitchen'))!;
    const touch = await page.context().newCDPSession(page), send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: { x: number; y: number }) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
    // What is said leaves by itself after a few seconds: it is noted as it comes.
    await nexus(page).locator('mp-nexus-carry p').evaluate(el => { const said = (window as unknown as { said: string[] }).said = [] as string[]; new MutationObserver(() => said.push(el.textContent ?? '')).observe(el, { childList: true, characterData: true, subtree: true }); });
    await send('touchStart', { x, y });
    for (let i = 1; i <= 6; i++) await send('touchMove', { x: x + (to.x - x) * i / 6, y: y + (to.y - y) * i / 6 });
    await expect(nexus(page).locator('mp-nexus-carry .mark.hot')).toHaveAttribute('data-key', 'ground/kitchen');
    // Held over a room for a moment, both would play together: the finger comes back and lets go at once.
    await send('touchMove', { x, y }); await Promise.all([send('touchMove', to), send('touchEnd')]);
    await expect.poll(() => asked(page)).toEqual(expect.arrayContaining(['media_player.join', 'media_player.unjoin']));
    await expect.poll(() => page.evaluate(() => (window as unknown as { said: string[] }).said.join(' '))).toContain('La musique continue : Cuisine.');
    await expect(house(page)).not.toHaveAttribute('carrying');
    await speakers(page, 'sonos'); await expect(cover).toBeVisible(); await cover.tap();
    await expect(nexus(page).locator('mp-nexus-room')).toBeVisible();
    await expect(nexus(page).locator('mp-nexus-carry')).toHaveCount(0);
  });
});

test('from the keyboard, speakers that cannot take over play together', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page); await speakers(page, 'cast');
  const cover = nexus(page).locator('mp-nexus-carry .disc[data-key="ground/living"]');
  await expect(cover).toBeVisible(); await cover.focus(); await page.keyboard.press('ArrowRight');
  await expect(nexus(page).locator('mp-nexus-carry p')).toContainText('Salon et Cuisine jouent ensemble.');
  expect(await asked(page)).not.toContain('media_player.unjoin');
});

test('whoever is home stands above the house, and leaves it with them', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 990 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const above = () => house(page).evaluate(el => (el as House).scene.guests.filter(g => g.home).map(g => g.id).sort());
  const before = await above(); expect(before).toContain('person.mickael');
  await nexus(page).evaluate(el => { const v = el as Nexus; v.hass = { ...v.hass, states: { ...v.hass.states, 'person.mickael': { ...v.hass.states['person.mickael']!, state: 'not_home' } } }; });
  await expect.poll(above).toEqual(before.filter(id => id !== 'person.mickael'));
});

for (const [width, height] of [[1200, 990], [1440, 900], [390, 844], [820, 1180]] as const) test(`the names of the floors stand clear of the summary, however long it is, ${width} × ${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const gap = () => house(page).evaluate(el => {
    const head = (el.getRootNode() as ShadowRoot).querySelector('.shead')!.getBoundingClientRect();
    return Math.min(...[...el.shadowRoot!.querySelectorAll('.lift .tell')].filter(t => t.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map(t => t.getBoundingClientRect()).filter(t => t.left < head.right).map(t => t.top)) - head.bottom;
  });
  expect(await gap()).toBeGreaterThan(0);
  await nexus(page).evaluate(el => { const more = document.createElement('p'); more.style.height = '70px'; el.shadowRoot!.querySelector('.shead')!.append(more); });
  await expect.poll(gap).toBeGreaterThan(0);
});

test('at rest the time is drawn in stars, and stays written for who reads the page aloud', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem('mp-nexus.screensaver', JSON.stringify({ content: 'house', nightDim: false })));
  await open(page);
  await nexus(page).evaluate(el => (el as Nexus).fallAsleep());
  const clock = nexus(page).locator('.saver mp-nexus-star-clock');
  await expect(clock).toHaveAttribute('drawn', { timeout: 15_000 }); await expect(clock).toHaveAttribute('aria-label', /^\d\d:\d\d$/);
});
