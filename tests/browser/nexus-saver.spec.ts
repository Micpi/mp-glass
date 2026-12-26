import { test, expect, type Page } from '@playwright/test';

/** Weather, a timer, music, an alert and someone at home: every widget the screensaver can show. */
async function busyHouse(page: Page) {
  await page.locator('mp-nexus-view-v2').evaluate((view: HTMLElement & { hass: { states: Record<string, unknown> }; media?: string[] }) => {
    const now = Date.now();
    view.media = [...(view.media ?? []), 'media_player.tv'];
    view.hass = { ...view.hass, states: { ...view.hass.states,
      'weather.home': { entity_id: 'weather.home', state: 'rainy', attributes: { friendly_name: 'Maison', temperature: 14.2, temperature_unit: '°C' } },
      'timer.cuisine': { entity_id: 'timer.cuisine', state: 'active', attributes: { friendly_name: 'Cuisine', finishes_at: new Date(now + 754000).toISOString() } },
      'person.mickael': { entity_id: 'person.mickael', state: 'home', attributes: { friendly_name: 'Mickael' } },
      'binary_sensor.fumee': { entity_id: 'binary_sensor.fumee', state: 'on', attributes: { friendly_name: 'Détecteur de fumée', device_class: 'smoke' } },
      'media_player.tv': { entity_id: 'media_player.tv', state: 'playing', attributes: { friendly_name: 'TV', media_title: 'Studio' } } } };
  });
}
const box = (page: Page, selector: string) => page.locator('mp-nexus-view-v2').locator(selector).first().evaluate(e => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width }; });

test('the idle Nexus window closes without interrupting a new request', async ({ page }) => {
  await page.clock.install();
  await page.goto('/plus?v2');
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.evaluate(element => {
    const view = element as unknown as { overlay: string; voiceState: string };
    view.overlay = 'voice'; view.voiceState = 'idle';
  });
  const voice = nexus.locator('.modal.voice');
  await expect(voice).toBeVisible();
  await page.clock.runFor(3000);
  await nexus.evaluate(element => { (element as unknown as { voiceState: string }).voiceState = 'listening'; });
  await expect(nexus.locator('.vorb.listening')).toBeVisible();
  await page.clock.runFor(4000);
  await expect(voice).toBeVisible();
  await nexus.evaluate(element => { (element as unknown as { voiceState: string }).voiceState = 'idle'; });
  await expect(nexus.locator('.vorb.idle')).toBeVisible();
  await page.clock.runFor(5100);
  await expect(voice).toHaveCount(0);
});

test('a wake opens Nexus over the screensaver and the finished conversation closes it', async ({ page }) => {
  await page.clock.install();
  await page.goto('/plus?v2');
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.locator('button.rw', { hasText: 'Écran de veille' }).click();
  await nexus.getByRole('button', { name: 'Aperçu' }).click();
  await nexus.evaluate(async (element) => {
    const view = element as unknown as {
      voicePrefs: { speak: string; wake?: string }; wakeFor: string; wakeState: string; wakeListener?: object;
      woke(): Promise<void>; talk(): Promise<void>; listenSignal(): Promise<void>;
    };
    // The word is on and heard: without a listener, a wake is ignored.
    view.voicePrefs = { speak: 'off', wake: 'test' }; view.wakeFor = 'test:normal:true'; view.wakeState = 'armed';
    view.wakeListener = { paused: false, mic: async () => undefined, stop: () => undefined };
    view.talk = async () => undefined;
    view.listenSignal = async () => undefined;
    await view.woke();
  });
  await expect(nexus.locator('.saver')).toBeVisible();
  await expect(nexus.locator('.svoice')).toBeVisible();
  await nexus.evaluate((element) => {
    const view = element as unknown as { handsFree: boolean; voiceState: string; followUp(): void };
    view.handsFree = false; view.voiceState = 'idle'; view.followUp();
  });
  await page.clock.runFor(5100);
  await expect(nexus.locator('.svoice')).toHaveCount(0);
  await expect(nexus.locator('.saver')).toBeVisible();
});

for (const [name, size] of [['computer', { width: 1440, height: 900 }], ['landscape tablet', { width: 1180, height: 820 }], ['upright tablet', { width: 820, height: 1180 }], ['phone', { width: 390, height: 844 }]] as const) {
  test(`the screensaver lays out every widget beside the plan on a ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/plus?v2');
    const nexus = page.locator('mp-nexus-view-v2');
    await expect(nexus).toBeVisible();
    await busyHouse(page);
    await nexus.locator('button.rw', { hasText: 'Écran de veille' }).click();
    await nexus.locator('.layers button', { hasText: 'Plan 3D' }).click();
    for (const label of ['Minuteur', 'Qui est là', 'Météo', 'Musique', 'Alertes']) {
      const pill = nexus.locator('.pill', { hasText: label });
      if (await pill.getAttribute('aria-pressed') === 'false') await pill.click();
    }
    await nexus.getByRole('button', { name: 'Aperçu' }).click();
    const widgets = nexus.locator('.saver .sw');
    await expect(widgets).toHaveCount(5);
    // A style of another panel once shrank these to round 34 px buttons, stacked over each other.
    for (const widget of await widgets.all()) {
      const r = await widget.evaluate(e => e.getBoundingClientRect());
      expect(r.width).toBeGreaterThan(150);
      expect(r.height).toBeGreaterThan(40);
    }
    const [clock, plan, last] = [await box(page, '.saver .sclock'), await box(page, '.saver .splan'), await box(page, '.saver .sw:last-of-type')];
    const beside = clock.right <= plan.left + 1, below = Math.max(clock.bottom, last.bottom) <= plan.top + 1;
    expect(beside || below).toBe(true);
  });
}

test('the slideshow brings the next photo in with the transition chosen', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.addInitScript(() => localStorage.setItem('mp-nexus.screensaver', JSON.stringify({ content: 'photos', transition: 'circle', photoSeconds: 8 })));
  await page.clock.install();
  await page.goto('/plus?v2');
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.locator('button.rw', { hasText: 'Écran de veille' }).click();
  await expect(nexus.locator('select[aria-label="Transition"]')).toHaveValue('circle');
  await nexus.getByRole('button', { name: 'Aperçu' }).click();
  await expect(nexus.locator('.saver .pic')).toHaveCount(1);
  const first = await nexus.locator('.saver .pic .backdrop').first().getAttribute('style');
  await page.clock.runFor(9000);
  await expect(nexus.locator('.saver .pic')).toHaveCount(2);
  await expect(nexus.locator('.saver .pic.in.circle')).toHaveCount(1);
  expect(await nexus.locator('.saver .pic.in .backdrop').getAttribute('style')).not.toBe(first);
});

test('the plan of the screensaver turns and shows its layers in turn', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem('mp-nexus.screensaver', JSON.stringify({ content: 'plan', spin: 'fast', cycleLayers: true, layerSeconds: 10 })));
  await page.goto('/plus?v2&spatial');
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.locator('button.rw', { hasText: 'Écran de veille' }).click();
  await nexus.getByRole('button', { name: 'Aperçu' }).click();
  const viewer = nexus.locator('.saver mp-spatial-viewer');
  await expect(viewer).toHaveJSProperty('spin', 12);
  const chip = nexus.locator('.saver .slayer');
  await expect(chip).toBeVisible({ timeout: 10_000 });
  const before = await chip.textContent();
  const camera = () => viewer.evaluate((v: HTMLElement & { scene?: { view(): { offset: number[] } } }) => v.scene?.view().offset);
  await expect.poll(camera, { timeout: 10_000 }).toBeTruthy();
  const start = await camera();
  await page.waitForTimeout(800);
  expect(await camera()).not.toEqual(start);
  await expect.poll(() => chip.textContent(), { timeout: 15_000 }).not.toBe(before);
});

type Resting = HTMLElement & { dream?: number; scene?: { dreaming?: object; camera: { position: { toArray(): number[] } }; controls: { target: { toArray(): number[] } }; renderer: { render(...a: unknown[]): void }; outline: { clone(): { project(c: unknown): { x: number; y: number } } }[] } };
const rest = (page: Page, look: object = {}, saver: object = {}) => page.addInitScript(([look, saver]) => {
  localStorage.setItem('mp-nexus.appearance', JSON.stringify({ planStyle: 'hologram', ...look }));
  localStorage.setItem('mp-nexus.screensaver', JSON.stringify({ content: 'house', spin: 'fast', nightDim: false, ...saver }));
}, [look, saver]);
const sleep = (page: Page) => page.locator('mp-nexus-view-v2').evaluate(el => (el as unknown as { fallAsleep(): void }).fallAsleep());
/** How far the house reaches on the stage, 1 being its edge. */
const reach = (page: Page) => page.locator('mp-nexus-view-v2 mp-spatial-viewer').last().evaluate(el => { const s = (el as Resting).scene!; return Math.max(...s.outline.flatMap(c => { const p = c.clone().project(s.camera); return [Math.abs(p.x), Math.abs(p.y)]; })); });
const camera = (page: Page) => page.locator('mp-nexus-view-v2 mp-spatial-viewer').last().evaluate(el => (el as Resting).scene!.camera.position.toArray());

for (const [name, size] of [['computer', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]] as const) {
  test(`the living house turns on the page itself and gives it back on a ${name}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize(size); await rest(page);
    await page.goto('/?spatial&v2');
    const nexus = page.locator('mp-nexus-view-v2'), stage = nexus.locator('.stage-plan mp-spatial-viewer');
    await expect(stage.locator('canvas')).toBeVisible({ timeout: 20_000 });
    await stage.evaluate(el => { (el as unknown as { kept: boolean }).kept = true; });
    await sleep(page);
    // The same drawing goes on: no second one over it, no command left beside it.
    await expect(nexus.locator('.saver.house .sclock')).toBeVisible();
    await expect(nexus.locator('mp-spatial-viewer')).toHaveCount(1);
    expect(await stage.evaluate(el => (el as unknown as { kept: boolean }).kept)).toBe(true);
    await expect(nexus.locator('.sbar')).toBeHidden(); await expect(nexus.locator('.stools')).toBeHidden();
    const start = await camera(page);
    await expect.poll(async () => Math.hypot(...(await camera(page)).map((v, i) => v - start[i]!)), { timeout: 15_000 }).toBeGreaterThan(4);
    await page.waitForTimeout(4000);
    for (let i = 0; i < 4; i++) { expect(await reach(page)).toBeLessThan(1); await page.waitForTimeout(400); }
    await page.mouse.click(size.width / 2, size.height / 2);
    await expect(nexus.locator('.saver')).toHaveCount(0);
    await expect(nexus.locator('.sbar')).toBeVisible();
    await expect(stage).toHaveJSProperty('dream', undefined);
    expect(await nexus.evaluate(el => (el as unknown as { room: string }).room)).toBe('');
  });
}

test('the living house leaves a room and comes back to it', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 }); await rest(page);
  await page.goto('/?spatial&v2');
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.locator('.room-marker[data-room="living"] button').first().click({ timeout: 20_000 });
  await expect(nexus.locator('mp-nexus-room')).toBeVisible();
  await sleep(page);
  await expect(nexus.locator('mp-nexus-room')).toHaveCount(0);
  await expect(nexus.locator('mp-spatial-viewer')).not.toHaveAttribute('inside');
  await page.waitForTimeout(1500); await page.mouse.click(700, 450);
  await expect(nexus.locator('mp-nexus-room')).toBeVisible();
  await expect(nexus.locator('mp-spatial-viewer')).toHaveAttribute('inside');
});

test('the living house stands still with effects off, and is set from the page of the screensaver', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1180, height: 820 }); await rest(page, { motion: false }, { content: 'photos' });
  await page.goto('/plus?spatial&v2');
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.locator('button.rw', { hasText: 'Écran de veille' }).click();
  await nexus.locator('.layers button', { hasText: 'Maison vivante' }).click();
  await nexus.getByRole('button', { name: 'Aperçu' }).click();
  await expect(nexus.locator('.saver.house .dplan canvas')).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => nexus.locator('.saver mp-spatial-viewer').evaluate(el => !!(el as Resting).scene?.dreaming), { timeout: 15_000 }).toBe(true);
  await page.waitForTimeout(500); const start = await camera(page); await page.waitForTimeout(800);
  expect(await camera(page)).toEqual(start); expect(await reach(page)).toBeLessThan(1);
});

test('without the hologram, the living house is the plan as it is drawn elsewhere', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp-nexus.screensaver', JSON.stringify({ content: 'house' })));
  await page.goto('/plus?spatial&v2');
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.locator('button.rw', { hasText: 'Écran de veille' }).click();
  await expect(nexus.locator('.layers button', { hasText: 'Maison vivante' })).toHaveCount(0);
  await expect(nexus.locator('.layers button', { hasText: 'Plan 3D' })).toHaveAttribute('aria-pressed', 'true');
  await nexus.getByRole('button', { name: 'Aperçu' }).click();
  await expect(nexus.locator('.saver.plan .splan')).toBeVisible();
});
