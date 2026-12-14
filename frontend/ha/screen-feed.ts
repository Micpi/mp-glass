import { HOME_STYLES, type ScreenProfiles } from '../../shared/models';

interface Snapshot { revision: number; screens: ScreenProfiles; config_revision?: number; deployed?: boolean }
type Stop = () => void | Promise<void>;
interface Socket {
  addEventListener?(event: string, handler: () => void): void;
  removeEventListener?(event: string, handler: () => void): void;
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
  private waitingForSnapshot = false;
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
    if (this.listeners.size === 1 && this.socket.subscribeMessage) {
      this.socket.addEventListener?.('disconnected', this.disconnected);
      this.socket.addEventListener?.('ready', this.ready);
      this.socket.addEventListener?.('reconnected', this.ready);
      void this.start(++this.generation);
    }
    return () => {
      if (!this.listeners.delete(update) || this.listeners.size) return;
      this.socket.removeEventListener?.('disconnected', this.disconnected);
      this.socket.removeEventListener?.('ready', this.ready);
      this.socket.removeEventListener?.('reconnected', this.ready);
      this.close();
    };
  }

  private close() {
    this.generation++;
    this.waitingForSnapshot = false;
    clearTimeout(this.retry);
    if (this.stop) void unsubscribe(this.stop);
    this.stop = undefined;
  }

  private disconnected = () => {
    clearTimeout(this.retry);
    this.waitingForSnapshot = true;
  };

  private ready = () => {
    // Let HA restore the original subscription first. A snapshot, even at the
    // same revision, confirms it is alive. Replace only a silent subscription.
    if (!this.waitingForSnapshot) return;
    clearTimeout(this.retry);
    this.retry = setTimeout(() => {
      if (!this.waitingForSnapshot || !this.listeners.size) return;
      this.close();
      void this.start(this.generation);
    }, 3000);
  };

  private async start(generation: number, attempt = 0) {
    if (!this.socket.subscribeMessage || generation !== this.generation) return;
    try {
      // HA restores subscribeMessage on reconnect. Each subscription starts with the latest saved profiles.
      const stop = await this.socket.subscribeMessage(snapshot => {
        if (generation !== this.generation) return;
        this.waitingForSnapshot = false;
        clearTimeout(this.retry);
        this.accept(snapshot);
      }, { type: 'mp_glass/screens/subscribe' });
      if (generation !== this.generation) void unsubscribe(stop);
      else this.stop = stop;
    } catch (error) {
      if (generation !== this.generation || this.waitingForSnapshot) return;
      const code = (error as { code?: string })?.code;
      // The WebSocket may be ready before the integration registers its commands.
      // Bound the startup retries on older installations that never provide this API.
      if (code === 'unauthorized' || (code === 'unknown_command' && attempt >= 9)) return;
      const delay = Math.min(30000, 2000 * 2 ** attempt);
      this.retry = setTimeout(() => void this.start(generation, attempt + 1), delay);
    }
  }
}
