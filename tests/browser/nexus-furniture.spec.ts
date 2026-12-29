import { test, expect, type Page } from '@playwright/test';

type Material = { uniforms: Record<string, { value: unknown }> };
type Drawn = HTMLElement & { scene?: { group: { traverse(f: (o: { userData: { furniture?: boolean }; material?: Material }) => void): void }; rooms: Map<string, { glow: { material: Material } }>; renderer: { info: { programs: { diagnostics?: unknown }[] } } } };
const pieces = (page: Page) => page.locator('mp-nexus-view-v2 mp-spatial-viewer').first().evaluate(el => {
  const { scene } = el as Drawn, found: { room: string | undefined; power: number }[] = [];
  scene?.group.traverse(o => { if (o.userData.furniture) found.push({ room: [...scene.rooms].find(([, r]) => r.glow.material.uniforms.strength === o.material!.uniforms.power)?.[0], power: Number(o.material!.uniforms.power!.value) }); });
  return { found, broken: scene?.renderer.info.programs.filter(p => p.diagnostics).length ?? 0 };
});
for (const [name, look, rooms] of [['the hologram', { planStyle: 'hologram' }, ['living', 'dining', 'kitchen', 'bedroom', 'office', 'bath']], ['the usual plan', {}, Array(6).fill(undefined)]] as const) {
  test(`the glass furniture stands in ${name}`, async ({ page }) => {
    test.slow();
    const errors: string[] = []; page.on('console', m => { if (m.type() === 'error' && /THREE|shader/i.test(m.text())) errors.push(m.text()); }); page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(look => localStorage.setItem('mp-nexus.appearance', JSON.stringify(look)), look);
    await page.goto('/?spatial&v2&furnished');
    // In the hologram the large pieces of a room stand apart from its small ones, which are put away from afar.
    await expect.poll(async () => { const found = (await pieces(page)).found.map(p => p.room); return name === 'the hologram' ? [...new Set(found)] : found; }, { timeout: 20_000 }).toEqual([...rooms]);
    await page.waitForTimeout(500);
    expect((await pieces(page)).broken).toBe(0); expect(errors).toEqual([]);
    if (name !== 'the hologram') return;
    // The lamp of the living room reaches its sofa, and leaves it dark once out.
    const living = async () => (await pieces(page)).found.find(p => p.room === 'living')!.power, set = (state: string) => page.locator('mp-nexus-view-v2').evaluate((el, state) => {
      const view = el as HTMLElement & { hass: { states: Record<string, { attributes: object }> } }; view.hass = { ...view.hass, states: { ...view.hass.states, 'light.circuit_0': { ...view.hass.states['light.circuit_0']!, state, attributes: { ...view.hass.states['light.circuit_0']!.attributes, brightness: 200 } } as never } };
    }, state);
    await set('on'); await expect.poll(living).toBeGreaterThan(.2);
    await set('off'); await expect.poll(living, { timeout: 15_000 }).toBe(0);
  });
}
