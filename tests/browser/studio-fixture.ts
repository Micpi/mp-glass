import type { Page } from '@playwright/test';
import type { Hass } from '../../frontend/ha/client';
import type { Extra } from '../../shared/extras';
import type { ProjectConfig } from '../../shared/models';

declare global { interface Window { studioTest: { known: { persona: string; facts: { id: string; topic: string; text: string; at: number }[] }; saved: ProjectConfig[]; conflict?: ProjectConfig; project?: () => ProjectConfig; propose?: (title: string, edit: (p: ProjectConfig) => void, message?: string, extras?: Extra[]) => void; answers?: Record<string, unknown>[] } } }
interface StudioOptions { deployed?: boolean; project?: Partial<ProjectConfig>; admin?: boolean; user?: string; query?: string; lit?: boolean }

/** The whole Studio over the demonstration house: a plan, its equipment, three tracked devices and one occupant. */
export async function openStudio(page: Page, { project = {}, admin = true, user = 'test', query = '', deployed = true, lit = false }: StudioOptions = {}) {
  await page.goto('/?spatial&nearby&v2&scenes' + query);
  await page.waitForFunction(() => !!(window as unknown as { demo?: object }).demo);
  await page.evaluate(async ({ patch, admin, user, deployed, lit }) => {
    const projectModule = '/shared/project.ts', planModule = '/shared/spatial.ts', fixturesModule = '/tests/fixtures.ts';
    const [{ defaultProject }, { examplePlan }, { home }] = await Promise.all([import(projectModule), import(planModule), import(fixturesModule)]);
    const snapshot = home(3), demo = (window as unknown as { demo: { hass: Hass } }).demo.hass;
    const states = { ...snapshot.states, ...demo.states };
    let revision = 0, project: ProjectConfig = { ...defaultProject('Maison test'), spatial: examplePlan(), interface: { version: 2 }, ...patch };
    // The living room follows the first light of the house.
    if (lit) project.spatial!.floors[0]!.rooms[0]!.entityIds = ['light.circuit_0'];
    const session: Window['studioTest'] = window.studioTest = { known: { persona: 'standard', facts: [] }, saved: [], answers: [], project: () => structuredClone(project) };
    // What the integration keeps of the proposals: tests/test_proposals.py holds the real one.
    type Kept = { id: string; title: string; message?: string; author: string; created: number; status: string; base?: ProjectConfig; project?: ProjectConfig; extras?: Extra[] };
    const proposals: Kept[] = []; let send: ((event: { proposals: unknown[] }) => void) | undefined;
    const summaries = () => proposals.map(p => { const s = { ...p, reversible: p.status === 'accepted' }; delete s.base; delete s.project; delete s.extras; return s; }).reverse(), tell = () => send?.({ proposals: summaries() });
    session.propose = (title, edit, message, extras) => { const next = structuredClone(project); edit(next); proposals.push({ id: String(proposals.length + 1).padStart(32, '0'), title, message, author: 'Claude', created: 1798380000, status: 'waiting', base: structuredClone(project), project: next, ...(extras ? { extras } : {}) }); tell(); };
    const hass = {
      connection: { subscribeMessage: async (receive: typeof send) => { send = receive; tell(); return () => { send = undefined; }; } }, states, language: 'fr', user: { id: user, is_admin: admin }, callService: async () => undefined,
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
          case 'mp_glass/proposals/get': return structuredClone(proposals.find(p => p.id === message.proposal_id));
          case 'mp_glass/proposals/refuse': case 'mp_glass/proposals/accept': case 'mp_glass/proposals/take_back': {
            const p = proposals.find(x => x.id === message.proposal_id)!, before = project; session.answers!.push(structuredClone(message));
            if (message.type === 'mp_glass/proposals/refuse') { p.status = 'refused'; tell(); return {}; }
            if (session.conflict) { project = session.conflict; revision += 2; session.conflict = undefined; throw { code: 'conflict' }; }
            if (message.revision !== revision) throw { code: 'conflict' };
            project = message.project as ProjectConfig; revision++; Object.assign(p, message.type === 'mp_glass/proposals/accept' ? { status: 'accepted', base: before, project, extras: ((message.extras ?? []) as Extra[]).filter(e => e.kind !== 'guest') } : { status: 'taken_back' }); tell(); return structuredClone({ revision, project });
          }
          case 'mp_glass/assistant/facts': return structuredClone(session.known);
          case 'mp_glass/assistant/persona': session.known.persona = String(message.persona); return structuredClone(session.known);
          case 'mp_glass/assistant/facts/add': session.known.facts.push({ id: `f${session.known.facts.length + 1}`, topic: String(message.topic), text: String(message.text), at: Date.now() / 1000 }); return structuredClone(session.known);
          case 'mp_glass/assistant/facts/remove': session.known.facts = session.known.facts.filter(k => k.id !== message.fact); return structuredClone(session.known);
          // The scenes and the guests live beside the project: the demonstration house answers for them.
          default: if (/^(mp_glass\/(scenes|guests)|tts)\//.test(String(message.type))) return demo.callWS(message); throw Error('unexpected command');
        }
      },
    };
    const panel = document.createElement('mp-glass-settings') as HTMLElement & { hass: unknown };
    panel.hass = hass; document.body.replaceChildren(panel);
  }, { patch: project, admin, user, deployed, lit });
  const studio = page.locator('mp-glass-settings');
  await studio.getByRole('button', { name: 'Enregistrer', exact: true }).first().waitFor();
  return studio;
}
