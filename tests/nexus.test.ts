import { describe, expect, it } from 'vitest';
import { home } from './fixtures';
import { MPDiscoveryEngine } from '../shared/discovery';
import { defaultProject, interfaceVersion, parseProject, projectChanges } from '../shared/project';
import { MPDashboardComposer } from '../shared/presentation';

describe('MP Nexus v2 interface', () => {
  it('opens a new project on v2, and keeps v1 for a stored project that never chose', () => {
    const fresh = defaultProject(), stored = { ...fresh, interface: undefined };
    delete stored.interface;
    expect(interfaceVersion(fresh)).toBe(2);
    expect(interfaceVersion(stored)).toBe(1);
    expect(interfaceVersion(parseProject(fresh))).toBe(2);
    expect(() => parseProject({ ...fresh, interface: { version: 3 } })).toThrow();
    expect(projectChanges(stored, fresh)).toEqual([{ field: 'interface' }]);
    expect(projectChanges(stored, { ...stored, interface: { version: 1 } })).toEqual([]);
  });
  it('draws every page in the v2 view, with Multimédia, Plus and the plan beside each page', () => {
    const project = defaultProject();
    const dashboard = MPDashboardComposer.compose(MPDiscoveryEngine.discover(home(), project), project);
    expect(dashboard.views.every(view => view.type === 'custom:mp-nexus-view-v2')).toBe(true);
    expect(dashboard.views.map(view => view.path)).toEqual(expect.arrayContaining(['home', 'lights', 'rooms', 'media', 'plus', 'info']));
    expect(dashboard.views.every(view => 'mp_spatial' in view)).toBe(true);
  });
  it('leaves the v1 dashboard as it was', () => {
    const project = { ...defaultProject(), interface: { version: 1 as const } };
    const dashboard = MPDashboardComposer.compose(MPDiscoveryEngine.discover(home(), project), project);
    expect(dashboard.views.every(view => view.type === 'custom:mp-glass-view-v5')).toBe(true);
    expect(dashboard.views.map(view => view.path)).not.toContain('media');
    expect(dashboard.views.filter(view => 'mp_spatial' in view).map(view => view.path)).toEqual(['home']);
  });
});
