import { test, expect } from '@playwright/test';

test('a single thermostat opens directly inside the room climate pop-up', async ({ page }) => {
  test.slow();
  await page.goto('/?spatial&v2');
  await page.evaluate(() => {
    const demo = (window as unknown as { demo: { hass: import('../../frontend/ha/client').Hass; calls: unknown[] } }).demo;
    let saved: string | undefined;
    demo.hass.fetchWithAuth = async (path, init) => {
      if (!path.includes('/api/config/automation/config/mp_nexus_thermal_')) return new Response(null, { status: 404 });
      if (init?.method === 'POST') {
        saved = String(init.body);
        demo.calls.push({ schedule: JSON.parse(saved) });
        return new Response('{}', { status: 200 });
      }
      return saved ? new Response(saved, { status: 200 }) : new Response(null, { status: 404 });
    };
  });
  const nexus=page.locator('mp-nexus-view-v2');
  await nexus.getByRole('group',{name:'Ambiance du plan',exact:true}).getByRole('button',{name:'Climat',exact:true}).click();
  const viewer=nexus.locator('mp-spatial-viewer').first();
  await viewer.getByRole('button',{name:/^Climat · Cuisine ·/}).click();
  const popup=viewer.locator('dialog.equipment-popup'), card=popup.locator('mp-room-thermostat');
  await expect(card).toBeVisible();
  const modeGlow = async (mode: string) => card.getByRole('button', { name: mode, exact: true })
    .locator('.mode-symbol').evaluate(e => getComputedStyle(e, '::before').opacity);
  expect(await modeGlow('Climatisation')).toBe('1');
  expect(await modeGlow('Chauffage')).toBe('0');
  const cool = card.locator('[data-air=cool]');
  await expect(cool.locator('.air-streams')).toHaveAttribute('mask', 'url(#air-mask)');
  const coolTip = await cool.locator('.mote').first().evaluate(path => (path as SVGPathElement).getPointAtLength((path as SVGPathElement).getTotalLength()).x);
  expect(coolTip).toBeLessThan(Number(await cool.getAttribute('data-air-end')));
  await page.screenshot({path:'/tmp/mp-nexus-room-thermostat-preview.png'});
  await expect(popup.locator(':scope > header')).toContainText('Cuisine');
  await expect(popup.locator('.ambient-list')).toHaveCount(0);
  const control=card.getByRole('slider',{name:'Consigne'});
  const initial=Number(await control.getAttribute('aria-valuenow'));
  await card.getByRole('button',{name:'Monter la consigne · Consigne'}).click();
  await expect(control).toHaveAttribute('aria-valuenow',String(initial+1));
  await expect(card.getByText('Consigne confirmée',{exact:true})).toBeVisible({timeout:20_000});
  const calls = await page.evaluate(() => (window as unknown as { demo: { calls: unknown[] } }).demo.calls);
  expect(calls).toContainEqual({domain:'climate',service:'set_temperature',data:{entity_id:'climate.cuisine',temperature:initial+1}});
  const rect=await control.boundingBox();
  const view=await card.locator('svg.plot').boundingBox();
  expect(rect!.height/view!.height).toBeGreaterThan(.67);
  const x=rect!.x+rect!.width/2, y=rect!.y+rect!.height*.86;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+view!.width*.12,y,{steps:5});
  const dragged=Number(await control.getAttribute('aria-valuenow'));
  expect(dragged).toBeGreaterThan(initial+1);
  expect(await page.evaluate(() => (window as unknown as { demo: { calls: unknown[] } }).demo.calls.length)).toBe(calls.length);
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => (window as unknown as { demo: { calls: unknown[] } }).demo.calls.length)).toBe(calls.length+1);
  await card.getByRole('button',{name:'Historique',exact:true}).click();
  await expect(card.locator('mp-room-thermal-history')).toBeVisible();
  await expect(card.getByRole('button',{name:'6 h',exact:true})).toHaveAttribute('aria-pressed','true');
  await card.getByRole('button',{name:'Programme hebdomadaire'}).click();
  const schedule=card.locator('mp-room-thermal-schedule');
  await schedule.getByRole('button',{name:'Ajouter une plage'}).click();
  await expect(schedule.getByRole('button',{name:'Enregistrer'})).toBeEnabled();
  await schedule.getByRole('button',{name:'Enregistrer'}).click();
  await expect(schedule.getByRole('status').filter({hasText:'Programme enregistré'})).toContainText('Programme enregistré');
  const scheduled=await page.evaluate(()=>(window as unknown as {demo:{calls:unknown[]}}).demo.calls);
  expect(scheduled).toContainEqual({schedule:expect.objectContaining({id:'mp_nexus_thermal_cuisine'})});
  await popup.getByRole('button',{name:'Fermer',exact:true}).click();
  await expect(popup).toHaveCount(0);
});

test('the thermal glass and controls fit on a narrow phone', async ({ page }) => {
  await page.goto('/?spatial&v2');
  const nexus=page.locator('mp-nexus-view-v2');
  await nexus.getByRole('group',{name:'Ambiance du plan',exact:true}).getByRole('button',{name:'Climat',exact:true}).click();
  const viewer=nexus.locator('mp-spatial-viewer').first();
  await viewer.getByRole('button',{name:/^Climat · Cuisine ·/}).click();
  const popup=viewer.locator('dialog.thermal-popup'), card=popup.locator('mp-room-thermostat');
  await expect(card).toBeVisible();
  const reading=card.locator('.fixed-reading strong');
  await expect(reading).toHaveText('26,8 °C');
  await expect(card.locator('svg.plot .ambient-core')).toBeVisible();
  await expect(card.locator('header .ambient-readout')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  const plot=card.locator('svg.plot'), bounds=await plot.boundingBox();
  await expect(reading).toBeInViewport();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(390);
  await expect(card.getByRole('button',{name:'Historique',exact:true})).toBeInViewport();
  await expect(card.getByRole('button',{name:'Monter la consigne · Consigne'})).toBeInViewport();
  await page.screenshot({path:'/tmp/mp-nexus-room-thermostat-mobile.png'});
  const fan=card.locator('.fan-disclosure');
  await expect(fan.locator('.fan-shell')).toBeHidden();
  await fan.locator('summary').click();
  await expect(fan.locator('.fan-value')).toHaveText('Moyenne');
  await expect(fan.locator('.fan-art .rotor path')).toHaveCount(3);
  await expect(fan.getByRole('button',{name:'Moyenne',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('the room popup animates heating demand when the thermostat has no hvac_action', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?spatial&v2');
  await page.evaluate(() => {
    const { hass } = (window as unknown as { demo: { hass: import('../../frontend/ha/client').Hass } }).demo;
    hass.states['climate.cuisine'] = {
      entity_id: 'climate.cuisine',
      state: 'heat',
      attributes: { current_temperature: 19.1, temperature: 24, min_temp: 7, max_temp: 35, hvac_modes: ['off', 'heat'], fan_modes: ['low', 'high'], fan_mode: 'high', supported_features: 393 },
    };
  });
  const nexus = page.locator('mp-nexus-view-v2');
  await nexus.getByRole('group', {name:'Ambiance du plan',exact:true}).getByRole('button',{name:'Climat',exact:true}).click();
  const viewer = nexus.locator('mp-spatial-viewer').first();
  await viewer.getByRole('button',{name:/^Climat · Cuisine ·/}).click();
  const card = viewer.locator('dialog.thermal-popup mp-room-thermostat');
  await expect(card.locator('[data-air=heat] .mote').first()).toHaveCSS('animation-play-state', 'running');
  await expect(card.getByText('En chauffe', { exact: true })).toHaveCount(0);
  const heat = card.locator('[data-air=heat]');
  await expect(heat.locator('.air-streams')).toHaveAttribute('mask', 'url(#air-mask)');
  const heatTip = await heat.locator('.mote').first().evaluate(path => (path as SVGPathElement).getPointAtLength((path as SVGPathElement).getTotalLength()).x);
  expect(heatTip).toBeGreaterThan(Number(await heat.getAttribute('data-air-end')));
  await card.locator('.fan-disclosure summary').click();
  await expect(card.getByText('Souffle estimé')).toBeVisible();
  await expect(card.locator('.rotor')).toHaveCSS('animation-play-state', 'running');
  await card.getByRole('group', {name:'Mode',exact:true}).getByRole('button',{name:'Arrêt',exact:true}).click();
  await expect(card.locator('[data-air]')).toHaveCount(0);
  await expect(card.locator('.rotor')).toHaveCSS('animation-play-state', 'paused');
});
