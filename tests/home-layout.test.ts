import { describe, expect, it } from 'vitest';
import { screenChoice, resolveLayout } from '../frontend/home-layout';
import { defaultProject, parseProject, projectChanges } from '../shared/project';
import { MPDiscoveryEngine } from '../shared/discovery';
import { MPDashboardComposer } from '../shared/presentation';
import { home } from './fixtures';

const screens = {
  screen_kitchen: { name: 'Cuisine', style: 'immersion', roomId: 'kitchen' },
  screen_tv: { name: 'Télévision', style: 'activite', tv: true },
} as const;

describe('Home styles per screen', () => {
  it('uses Original for new, invalid and orphaned devices, without auto-assigning a profile', () => {
    for (const raw of [null, {}, 1, { style: 'unknown' }, { profile: 'constructor' }, { profile: 'screen_removed' }]) {
      expect(resolveLayout(screenChoice(raw), screens)).toEqual({ style: 'original' });
    }
    expect(resolveLayout(screenChoice({ style: 'maison', tv: 'no' }), screens)).toEqual({ style: 'maison' });
    expect(resolveLayout(screenChoice({ profile: 'screen_tv' }), screens)).toEqual({ style: 'activite', tv: true });
    expect(resolveLayout(screenChoice({ profile: 'screen_kitchen' }), screens)).toEqual({ style: 'immersion', roomId: 'kitchen' });
  });

  it('validates profiles, reports changes and passes only v2 views the saved screens', () => {
    const before = parseProject({ ...defaultProject(), interface: { version: 2 } });
    const project = parseProject({ ...before, interface: { version: 2, screens } });
    expect(projectChanges(before, project)).toEqual([{ field: 'interface' }]);
    const graph = MPDiscoveryEngine.discover(home(2), project);
    for (const view of MPDashboardComposer.compose(graph, project).views) expect(view).toMatchObject({ mp_screens: screens });
    project.interface!.version = 1;
    expect(MPDashboardComposer.compose(graph, project).views[0]).not.toHaveProperty('mp_screens');
    for (const invalid of [{ name: ' ', style: 'maison' }, { name: 'TV', style: 'bad' }, { ...screens.screen_tv, tv: 1 }]) {
      expect(() => parseProject({ ...before, interface: { version: 2, screens: { screen_test: invalid } } })).toThrow('invalid_project');
    }
  });
});
