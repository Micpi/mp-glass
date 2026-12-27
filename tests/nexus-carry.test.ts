import { describe, expect, it } from 'vitest';
import type { HAState } from '../shared/models';
import { carryWay, receiver, roomPlaying, type CarryRoom } from '../frontend/v2/carry';

const GROUPING = 524288, player = (id: string, state = 'idle', more: Record<string, unknown> = {}): HAState => ({ entity_id: id, state, attributes: { supported_features: GROUPING, ...more } }) as HAState;
const states = Object.fromEntries([
  player('media_player.salon', 'playing'), player('media_player.cuisine'), player('media_player.tv', 'playing', { device_class: 'tv' }), player('media_player.spa', 'unavailable'),
  player('media_player.cast_a', 'playing'), player('media_player.cast_b'), player('media_player.ma_a', 'playing'), player('media_player.ma_b', 'off', { supported_features: 0 }),
].map(s => [s.entity_id, s]));
const system = (id: string) => id.includes('cast') ? 'cast' : id.includes('ma_') ? 'music_assistant' : 'sonos';
const way = (a: string, b: string, now = states) => carryWay(now, system, `media_player.${a}`, `media_player.${b}`);
const room = (id: string, ...players: string[]): CarryRoom => ({ key: `ground/${id}`, floor: 'ground', id, name: id, players: players.map(p => `media_player.${p}`) });

describe('music carried from a room to another', () => {
  it('says only what the speakers can really do', () => {
    expect(way('salon', 'cuisine')).toEqual({ move: 'handoff', join: true });
    // Nothing tells that a Cast group goes on without the one that leads it: they only play together.
    expect(way('cast_a', 'cast_b')).toEqual({ move: undefined, join: true });
    expect(way('ma_a', 'ma_b')).toEqual({ move: 'transfer', join: false });
  });
  it('offers nothing between two systems, to itself, or to a speaker that does not answer', () => {
    expect(way('salon', 'cast_b')).toBeUndefined(); expect(way('salon', 'salon')).toBeUndefined(); expect(way('salon', 'spa')).toBeUndefined(); expect(way('salon', 'missing')).toBeUndefined();
  });
  it('towards a room that already plays with it, only stops the first one', () => {
    const members = ['media_player.salon', 'media_player.cuisine'], together = { ...states, 'media_player.salon': player('media_player.salon', 'playing', { group_members: members }), 'media_player.cuisine': player('media_player.cuisine', 'playing', { group_members: members }) };
    expect(way('salon', 'cuisine', together)).toEqual({ move: 'leave', join: true });
  });
  it('never takes a television for a speaker', () => {
    expect(roomPlaying(states, room('salon', 'tv', 'salon'))).toBe('media_player.salon'); expect(roomPlaying(states, room('cinema', 'tv'))).toBeUndefined();
    expect(receiver(states, system, 'media_player.salon', room('cuisine', 'tv', 'cuisine'))?.to).toBe('media_player.cuisine'); expect(receiver(states, system, 'media_player.salon', room('cinema', 'tv'))).toBeUndefined();
  });
});
