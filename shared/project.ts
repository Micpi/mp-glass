import Ajv from 'ajv';
import schema from './project.schema.json';
import type { InterfaceVersion, ProjectConfig } from './models';
import { parseSpatial } from './spatial';
const validate = new Ajv({ allErrors: true, strict: true }).compile<ProjectConfig>(schema);
export function parseProject(value: unknown): ProjectConfig {
  if (!validate(value)) throw new Error('invalid_project');
  if (value.spatial) parseSpatial(value.spatial);
  return structuredClone(value);
}
/** Pick two meaningful initials for the logo, ignoring trailing Roman-numeral site numbers. */
export function projectLogoMark(name: string): string {
  const words = name.trim().split(/\s+/).filter(word => word && !/^(?:i{1,3}|iv|v|vi{0,3}|ix|x)$/i.test(word));
  return words.slice(0, 2).map(word => Array.from(word)[0] ?? '').join('').toLocaleUpperCase() || 'MP';
}
export function defaultProject(name = 'MP Nexus'): ProjectConfig {
  return { schema_version: 2, project: { name }, appearance: { preset: 'glass-blue', logoMark: projectLogoMark(name), accent: '#69b7ff', secondaryAccent: '#f1bd86', glassTint: '#102f49', glassOpacity: .62, glassBlur: 22, borderStrength: .22, shadowStrength: .38, radius: 22, backgroundDim: .44, backgroundPosition: 'right', backgroundBlur: 0, backgroundSaturation: 1, density: 'comfortable', fontStyle: 'elegant', iconStyle: 'tile', cardStyle: 'standard', cardColumns: 4, cardGap: 12, maxWidth: 1560, heroHeight: 455, motion: true, showHero: true, showClock: true, showOverview: false, showFooter: true, showSettingsShortcut: true, showCardDetails: true, showBrightness: true, eyebrow: 'Une maison plus simple à vivre', subtitle: 'Vos équipements sont prêts, pièce par pièce.', quote: 'Les plus beaux moments commencent à la maison.', sectionTitle: 'Lumières', sectionSubtitle: 'Contrôle rapide de tous les éclairages détectés' }, navigation: { items: ['home','lights','rooms'], showLabels: true }, roles: {}, overrides: {} };
}
/** The project with every setting it leaves unsaid at its default, as the Studio edits it. */
export function completeProject(project: ProjectConfig): ProjectConfig {
  const defaults = defaultProject(project.project.name);
  return { ...project, appearance: { ...defaults.appearance, ...project.appearance }, navigation: project.navigation ?? defaults.navigation };
}
export function migrateProject(value: unknown): ProjectConfig {
  if (value && typeof value === 'object' && (value as {schema_version?:number}).schema_version === 1) {
    const legacy = structuredClone(value) as Record<string, unknown>;
    const identity = legacy.project as {name?:string} | undefined;
    const defaults = defaultProject(identity?.name ?? 'MP Nexus');
    return parseProject({ ...defaults, ...legacy, schema_version: 2, appearance: { ...defaults.appearance, ...(legacy.appearance as object ?? {}) }, navigation: defaults.navigation });
  }
  return parseProject(value);
}
/** The interface the dashboard draws: v1 until MP Nexus v2 is chosen in the Studio. */
export function interfaceVersion(project: ProjectConfig): InterfaceVersion { return project.interface?.version ?? 1; }
/** What differs between two projects, by user-facing area: enough for a human summary, never a raw JSON diff. */
export type ProjectChange = { field: 'name' | 'appearance' | 'navigation' | 'interface' | 'presence' | 'overrides' | 'spatial' | 'roles'; count?: number };
export function projectChanges(before: ProjectConfig, after: ProjectConfig): ProjectChange[] {
  const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const differing = (a: object, b: object) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(key => !same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])).length;
  const changes: ProjectChange[] = [];
  if (before.project.name !== after.project.name) changes.push({ field: 'name' });
  const appearance = differing(before.appearance, after.appearance);
  if (appearance) changes.push({ field: 'appearance', count: appearance });
  if (!same(before.navigation, after.navigation)) changes.push({ field: 'navigation' });
  if (interfaceVersion(before) !== interfaceVersion(after) || !same(before.interface?.screens ?? {}, after.interface?.screens ?? {}) || !same(before.interface?.voice, after.interface?.voice)) changes.push({ field: 'interface' });
  if (!same(before.presence, after.presence)) changes.push({ field: 'presence' });
  const overrides = differing(before.overrides, after.overrides);
  if (overrides) changes.push({ field: 'overrides', count: overrides });
  if (!same(before.spatial, after.spatial)) changes.push({ field: 'spatial' });
  if (!same(before.roles, after.roles)) changes.push({ field: 'roles' });
  return changes;
}
