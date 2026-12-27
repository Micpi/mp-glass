import type { HomeLayout, MPHomeGraph, ProjectConfig } from '../shared/models';
import { MPDashboardComposer } from '../shared/presentation';
import type { Hass } from './ha/client';
import { tr } from './i18n';

type Page = ReturnType<typeof MPDashboardComposer.compose>['views'][number];
type NexusView = HTMLElement & { preview: boolean; previewLayout?: HomeLayout; hass?: Hass; setConfig(page: Page): void };

/** The real home page of MP Nexus beside the settings: one page kept from section to section, that nobody can touch and that commands nothing. */
export class StudioPreview {
  private view?: NexusView;
  private frame = 0;
  private composed?: { graph: MPHomeGraph; project: ProjectConfig; photo?: 'day' | 'night'; page: Page };
  private hassFrom?: Hass;
  private next?: () => void;

  /** Places the page in `box` and shows the project as it is being edited, once a frame at most while a slider moves; `photo` holds the picture of the day or of the night, whatever the hour, while it is being chosen; `layout` is the style of the screen on show. */
  show(box: Element, graph: MPHomeGraph, project: ProjectConfig, hass: Hass, photo?: 'day' | 'night', layout: HomeLayout = { style: 'original' }) {
    if (!this.view) {
      this.view = document.createElement('mp-nexus-view-v2') as NexusView;
      this.view.preview = true;
      this.view.inert = true;
    }
    const view = this.view;
    this.next = () => {
      if (view.parentNode !== box) box.append(view);
      if (JSON.stringify(view.previewLayout) !== JSON.stringify(layout)) view.previewLayout = layout;
      if (this.hassFrom !== hass) { this.hassFrom = hass; view.hass = { ...hass, callService: async () => undefined }; }
      if (this.composed?.graph !== graph || this.composed.project !== project || this.composed.photo !== photo) {
        this.composed = { graph, project, photo, page: this.page(graph, project) };
        const a = project.appearance, night = photo === 'night' && a.nightWallpaper;
        view.setConfig(photo ? { ...this.composed.page, mp_appearance: { ...a, ...(night ? { wallpaper: night, backgroundUrl: undefined } : {}), nightWallpaper: undefined } } : this.composed.page);
      }
    };
    if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.next?.(); });
  }
  hide() { cancelAnimationFrame(this.frame); this.frame = 0; this.view?.remove(); }

  /** A change of look alone keeps the plan already resolved, so that the house is not built again at each step of a slider. */
  private page(graph: MPHomeGraph, project: ProjectConfig): Page {
    const known = this.composed, before = known?.project;
    if (known && before && known.graph === graph && (Object.keys({ ...before, ...project }) as (keyof ProjectConfig)[]).every(key => key === 'appearance' || before[key] === project[key])) {
      return { ...known.page, mp_appearance: project.appearance };
    }
    // The devices followed have a page of their own in the Studio: here they would only stand in front of the house.
    return MPDashboardComposer.compose(graph, { ...project, presence: { ...project.presence, enabled: false } }, false, tr('Inventaire')).views[0]!;
  }
}
