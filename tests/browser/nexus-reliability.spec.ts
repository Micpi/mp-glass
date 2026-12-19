import { test, expect } from '@playwright/test';
import type { Hass } from '../../frontend/ha/client';

type Screen = HTMLElement & { hass: Hass };
const view = 'mp-nexus-view-v2', demo = '?spatial&v2&floors&laundry&security&scenes&music';

test('Plus, Security and the spoken summary agree when a window opens and closes', async ({ page }) => {
  await page.goto('/plus' + demo);
  const nexus = page.locator(view);
  const setWindow = (state: string) => nexus.evaluate((el: Screen, value) => {
    const id = 'binary_sensor.chambre_fenetre';
    el.hass = { ...el.hass, states: { ...el.hass.states, [id]: { ...el.hass.states[id]!, state: value } } };
  }, state);
  await setWindow('on');
  const security = nexus.locator('.main button.rw').filter({ hasText: 'Sécurité' }).first();
  await expect(security).toContainText('1 ouvert');
  await security.click();
  await expect(nexus.locator('.side')).toContainText('Chambre · Fenêtre');
  await expect(nexus.locator('.side')).toContainText('1 ouvert');
  const summary = () => nexus.evaluate(async (el: Screen & { ask(text: string, voice: boolean): Promise<void>; answer: { text: string } }) => {
    await el.ask('Résume la maison', true);
    return el.answer.text;
  });
  expect(await summary()).toContain('Chambre · Fenêtre');
  await setWindow('off');
  await expect(security).toContainText('Tout est fermé');
  await expect(nexus.locator('.side')).toContainText('Tout est fermé');
  expect(await summary()).not.toContain('Chambre · Fenêtre');
});

test('partial and missing readings do not imply closed, off or quiet', async ({ page }) => {
  await page.goto('/' + demo);
  const nexus = page.locator(view);
  await nexus.evaluate((el: Screen) => {
    const states = { ...el.hass.states };
    for (const id of ['cover.salon_rideau', 'cover.cuisine_store']) states[id] = { ...states[id]!, state: 'unknown' };
    el.hass = { ...el.hass, states };
  });
  await expect(nexus.locator('.stat').first()).toContainText('1 ouvert · 2 inconnus');
  await nexus.evaluate((el: Screen) => {
    el.hass = { ...el.hass, states: Object.fromEntries(Object.entries(el.hass.states).map(([id, s]) => [id, { ...s, state: 'unavailable' }])) };
  });
  await expect(nexus.locator('section.side')).toContainText('États incomplets');
  await expect(nexus.locator('.stat').first()).toContainText('4 inconnus');
  await expect(nexus.getByText(/Tout est (calme|éteint|fermé)/)).toHaveCount(0);
});

test('refusal, late state confirmation and timeout are distinct and never replayed', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.install();
  await page.goto('/lights' + demo);
  const nexus = page.locator(view), toggle = nexus.getByRole('switch').first();
  await nexus.evaluate((el: Screen) => {
    el.dataset.calls = '0';
    el.hass = { ...el.hass, callService: async (_domain, service, data) => {
      const call = Number(el.dataset.calls) + 1;
      el.dataset.calls = String(call);
      if (call === 1) throw { code: 'unauthorized' };
      if (call === 2) {
        window.setTimeout(() => {
          const states = { ...el.hass.states };
          for (const id of data.entity_id as string[]) states[id] = { ...states[id]!, state: service === 'turn_on' ? 'on' : 'off' };
          el.hass = { ...el.hass, states };
        }, 3000);
      } else return new Promise(() => {});
    } };
  });
  const feedback = nexus.locator('.command-status');
  await toggle.click();
  await expect(feedback).toContainText('Commande refusée');
  await expect(feedback).toContainText('Garage');
  await feedback.getByRole('button', { name: 'Fermer' }).click();
  const before = await toggle.getAttribute('aria-checked');
  await toggle.click();
  await page.clock.fastForward(750);
  await expect(feedback).toContainText('En attente');
  await page.clock.fastForward(3000);
  await expect(feedback).toHaveCount(0);
  await expect(toggle).not.toHaveAttribute('aria-checked', before!);
  await toggle.click();
  await page.clock.fastForward(11000);
  await expect(feedback).toContainText('Délai dépassé');
  await expect(nexus).toHaveAttribute('data-calls', '3');
  expect(errors).toEqual([]);
});

for (const [width, height] of [[390, 844], [820, 1180], [1440, 900], [1920, 1080]] as const) {
  test(`offline at ${width}px keeps controls suspended until fresh states arrive`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/lights' + demo);
    const nexus = page.locator(view);
    await nexus.evaluate((el: Screen) => {
      const connection = new EventTarget();
      el.dataset.calls = '0';
      el.dataset.refresh = '0';
      const original = el.hass;
      el.hass = { ...original, connection,
        callService: async () => { el.dataset.calls = String(Number(el.dataset.calls) + 1); },
        callWS: async <T>(msg: Record<string, unknown>) => {
          if (msg.type !== 'get_states') return original.callWS<T>(msg);
          el.dataset.refresh = String(Number(el.dataset.refresh) + 1);
          if (el.dataset.refresh === '1') throw Error('offline');
          return Object.values(original.states).map(s => s.entity_id.startsWith('light.') ? { ...s, state: 'on' } : s) as T;
        },
      };
    });
    const connection = (event: string) => nexus.evaluate((el: Screen, ev) => (el.hass.connection as EventTarget).dispatchEvent(new Event(ev)), event);
    const old = await nexus.getByRole('switch').first().elementHandle();
    await connection('disconnected');
    const status = nexus.locator('.connection-status');
    await expect(status).toBeInViewport();
    await expect(status).toContainText('Dernière synchronisation à');
    await expect(status).toContainText('Commandes suspendues');
    await expect(nexus.getByRole('switch')).toHaveCount(0);
    await old.evaluate(el => (el as HTMLElement).click());
    await connection('ready');
    await expect(status).toContainText('Impossible');
    await status.getByRole('button', { name: 'Réessayer' }).click();
    await expect(status).toHaveCount(0);
    await expect(nexus.getByRole('switch').first()).toHaveAttribute('aria-checked', 'true');
    await expect(nexus).toHaveAttribute('data-calls', '0');
    await expect(nexus).toHaveAttribute('data-refresh', '2');
  });
}

test('the classic view releases its old socket and stays suspended during a slow refresh', async ({ page }) => {
  await page.goto('/?spatial&v1');
  const classic = page.locator('mp-glass-view-v4');
  await classic.evaluate(async (el: Screen & { updateComplete: Promise<void> }) => {
    const first = new EventTarget(), next = new EventTarget();
    el.hass = { ...el.hass, connection: first };
    await el.updateComplete;
    el.hass = { ...el.hass, connection: next, callWS: () => new Promise(() => {}) };
    await el.updateComplete;
    first.dispatchEvent(new Event('disconnected'));
    await el.updateComplete;
  });
  const status = classic.locator('.connection-status');
  await expect(status).toHaveCount(0);
  await classic.evaluate((el: Screen) => {
    const connection = el.hass.connection as EventTarget;
    connection.dispatchEvent(new Event('disconnected'));
    connection.dispatchEvent(new Event('ready'));
  });
  await expect(status).toContainText('Actualisation des états');
  await expect(status).toContainText('Commandes suspendues');
});
