import type { Page } from '@playwright/test';
import type { Hass } from '../../frontend/ha/client';
import type { ProjectConfig } from '../../shared/models';

declare global { interface Window { studioTest: { saved: ProjectConfig[]; conflict?: ProjectConfig } } }
interface StudioOptions { deployed?: boolean; project?: Partial<ProjectConfig>; admin?: boolean; user?: string; query?: string }

/** The whole Studio over the demonstration house: a plan, its equipment, three tracked devices and one occupant. */
export async function openStudio(page: Page, { project = {}, admin = true, user = 'test', query = '', deployed = true }: StudioOptions = {}) {
  await page.goto('/?spatial&nearby&v2' + query);
  await page.waitForFunction(() => !!(window as unknown as { demo?: object }).demo);
  await page.evaluate(async ({ patch, admin, user, deployed }) => {
    const projectModule = '/shared/project.ts', planModule = '/shared/spatial.ts', fixturesModule = '/tests/fixtures.ts';
    const [{ defaultProject }, { examplePlan }, { home }] = await Promise.all([import(projectModule), import(planModule), import(fixturesModule)]);
    const snapshot = home(3), demo = (window as unknown as { demo: { hass: Hass } }).demo.hass;
    const states = { ...snapshot.states, ...demo.states };
    let revision = 0, project: ProjectConfig = { ...defaultProject('Maison test'), spatial: examplePlan(), interface: { version: 2 }, ...patch };
    const session: Window['studioTest'] = window.studioTest = { saved: [] };
    const hass = {
      connection: {}, states, language: 'fr', user: { id: user, is_admin: admin }, callService: async () => undefined,
      callWS: async (message: Record<string, unknown>) => {
        switch (message.type) {
          case 'mp_glass/project/get': return structuredClone({ revision, project, deployed });
          case 'mp_glass/project/save':
            if (session.conflict) { project = session.conflict; revision += 2; session.conflict = undefined; throw { code: 'conflict' }; }
            project = message.project as ProjectConfig; revision++; session.saved.push(structuredClone(project)); return structuredClone({ revision, project });
          case 'config/area_registry/list': return snapshot.areas;
          case 'config/floor_registry/list': return snapshot.floors;
          case 'config/device_registry/list': return snapshot.devices;
          case 'config/entity_registry/list': return snapshot.entities;
          case 'lovelace/dashboards/list': return [{ url_path: 'mp-glass', mode: 'storage' }];
          case 'lovelace/config': return { strategy: { type: 'custom:mp-glass' } };
          default: throw Error('unexpected command');
        }
      },
    };
    const panel = document.createElement('mp-glass-settings') as HTMLElement & { hass: unknown };
    panel.hass = hass; document.body.replaceChildren(panel);
  }, { patch: project, admin, user, deployed });
  const studio = page.locator('mp-glass-settings');
  await studio.getByRole('button', { name: 'Enregistrer', exact: true }).first().waitFor();
  return studio;
}
