import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { HOME_STYLES, type HomeLayout, type ScreenProfiles } from '../shared/models';

export const HOME_KEY = 'mp-nexus.home-layout';
const CHANGED = 'mp-nexus-home-layout';
export const PROFILES_SAVED = 'mp-nexus-screens-saved';
export type ScreenChoice = HomeLayout & { profile?: string };

/** A browser (including a wall WebView) follows one profile, independent of viewport and rotation. */
export function screenChoice(value: unknown): ScreenChoice {
  const x = value as Partial<ScreenChoice> | undefined;
  if (typeof x?.profile === 'string' && /^screen_[a-z0-9_-]{1,80}$/.test(x.profile)) return { style: 'original', profile: x.profile };
  if (!x?.style || !HOME_STYLES.includes(x.style)) return { style: 'original' };
  return { style: x.style, ...(x.tv === true ? { tv: true } : {}),
    ...(typeof x.roomId === 'string' && x.roomId.length && x.roomId.length <= 255 ? { roomId: x.roomId } : {}) };
}

export function resolveLayout(choice: ScreenChoice, profiles: ScreenProfiles): HomeLayout {
  return choice.profile ? screenChoice(profiles[choice.profile]) : choice;
}

function read(): ScreenChoice {
  try { return screenChoice(JSON.parse(localStorage.getItem(HOME_KEY) ?? 'null')); }
  catch { return { style: 'original' }; }
}

export class HomeScreen implements ReactiveController {
  choice = read();
  temporary = false;
  constructor(private host: ReactiveControllerHost) { host.addController(this); }
  set(value: ScreenChoice) {
    const choice = screenChoice(value);
    let temporary = false;
    try { localStorage.setItem(HOME_KEY, JSON.stringify(choice)); }
    catch { temporary = true; }
    window.dispatchEvent(new CustomEvent(CHANGED, { detail: { choice, temporary } }));
  }
  private changed = (event: Event) => {
    if (event instanceof StorageEvent && event.key !== null && event.key !== HOME_KEY) return;
    if (event instanceof CustomEvent) {
      this.choice = screenChoice(event.detail?.choice);
      this.temporary = !!event.detail?.temporary;
    } else {
      this.temporary = false;
      this.choice = read();
    }
    this.host.requestUpdate();
  };
  hostConnected() {
    if (!this.temporary) this.choice = read();
    window.addEventListener('storage', this.changed);
    window.addEventListener(CHANGED, this.changed);
    this.host.requestUpdate();
  }
  hostDisconnected() {
    window.removeEventListener('storage', this.changed);
    window.removeEventListener(CHANGED, this.changed);
  }
}
