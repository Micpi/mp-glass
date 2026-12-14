import { HOME_STYLES, type ScreenProfiles } from '../../shared/models';

interface Snapshot { revision: number; screens: ScreenProfiles; config_revision?: number; deployed?: boolean }
type Stop = () => void | Promise<void>;
interface Socket {
  subscribeMessage?: (receive: (data: Snapshot) => void, message: { type: string }) => Promise<Stop>;
}

const feeds = new WeakMap<object, ScreenFeed>();

/** One subscription for all the dashboard pages using this Home Assistant connection. */
export function screenFeed(connection: object) {
  let feed = feeds.get(connection);
  if (!feed) {
    feed = new ScreenFeed(connection);
    feeds.set(connection, feed);
  }
  return feed;
}

async function unsubscribe(stop: Stop) {
  try { await stop(); } catch { /* The socket may already be gone. */ }
}

class ScreenFeed {
  private latest?: Snapshot;
  private listeners = new Set<() => void>();
  private generation = 0;
  private stop?: Stop;
  private retry?: ReturnType<typeof setTimeout>;
  constructor(private socket: Socket) {}

  get screens() { return this.latest?.screens; }
  get configRevision() { return this.latest?.config_revision; }
  get deployed() { return this.latest?.deployed; }

  /** Studio saves on this connection and incoming snapshots may arrive in either order. */
  accept(snapshot: Snapshot) {
    if (!Number.isSafeInteger(snapshot?.revision) || snapshot.revision < 0 ||
        (this.latest && snapshot.revision < this.latest.revision)) return;
    const deployed = typeof snapshot.deployed === 'boolean' ? snapshot.deployed : this.deployed;
    const revision = Number.isSafeInteger(snapshot.config_revision) ? snapshot.config_revision! : this.configRevision;
    if (revision !== undefined && (revision < 0 || revision > snapshot.revision)) return;
    if (this.latest?.revision === snapshot.revision && deployed === this.deployed && revision === this.configRevision) return;
    const screens = snapshot.screens;
    if (!screens || typeof screens !== 'object' || Array.isArray(screens) ||
        Object.values(screens).some(p => !p || typeof p.name !== 'string' || !HOME_STYLES.includes(p.style))) return;
    this.latest = { revision: snapshot.revision, screens: this.latest?.revision === snapshot.revision ? this.latest.screens : screens,
      config_revision: revision, deployed };
    for (const update of this.listeners) update();
  }

  watch(update: () => void) {
    this.listeners.add(update);
    if (this.listeners.size === 1) void this.start(++this.generation);
    return () => {
      if (!this.listeners.delete(update) || this.listeners.size) return;
      this.generation++;
      clearTimeout(this.retry);
      if (this.stop) void unsubscribe(this.stop);
      this.stop = undefined;
    };
  }

  private async start(generation: number, delay = 2000) {
    if (!this.socket.subscribeMessage || generation !== this.generation) return;
    try {
      // HA restores subscribeMessage on reconnect. Each subscription starts with the latest saved profiles.
      const stop = await this.socket.subscribeMessage(snapshot => {
        if (generation === this.generation) this.accept(snapshot);
      }, { type: 'mp_glass/screens/subscribe' });
      if (generation !== this.generation) void unsubscribe(stop);
      else this.stop = stop;
    } catch (error) {
      // A connection can drop before the subscription is acknowledged. Keep the existing layout meanwhile.
      if (generation !== this.generation || (error as { code?: string })?.code === 'unknown_command') return;
      this.retry = setTimeout(() => void this.start(generation, Math.min(30000, delay * 2)), delay);
    }
  }
}
