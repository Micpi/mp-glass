/**
 * What a proposal may ask beside the project (custom_components/mp_glass/proposals_extras.py checks the same): a scene, the
 * style of Nexus, something it should know, a guest to invite. Without `before` it is new, without `after` it goes.
 */
export interface SceneShape { name: string; icon: string; transition: number; entities: { entity_id: string; state: string; attributes: Record<string, unknown> }[]; source?: string }
export interface FactShape { text: string; topic: string }
export interface GuestShape { name: string; kind: 'temporary' | 'permanent'; profile: 'read' | 'user'; local_only: boolean; until?: number }
export type Extra =
  | { kind: 'scene'; id: string; before?: SceneShape; after?: SceneShape }
  | { kind: 'persona'; before?: string; after: string }
  | { kind: 'fact'; before?: FactShape; after?: FactShape }
  | { kind: 'guest'; after: GuestShape };
export type StoredExtra = Exclude<Extra, { kind: 'guest' }>;

/** What takes accepted extras back, the last first. An invitation is ended from the page of the guests. */
export function reversed(extras: readonly Extra[]): StoredExtra[] {
  return extras.filter((e): e is StoredExtra => e.kind !== 'guest').reverse().map(e => {
    const turned = { ...e, before: e.after, after: e.before } as StoredExtra;
    if (turned.kind === 'persona') turned.after ??= 'standard';
    if (turned.before === undefined) delete turned.before;
    if (turned.after === undefined) delete (turned as { after?: unknown }).after;
    return turned;
  });
}
