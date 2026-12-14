import { describe, expect, it, vi } from 'vitest';
import { screenFeed } from '../frontend/ha/screen-feed';
import type { ScreenProfiles } from '../shared/models';

const screens = { screen_wall: { style: 'maison', name: 'Salon' } } as const;
type Send = (event: { revision: number; screens: ScreenProfiles }) => void;

describe('live Studio profiles', () => {
  it('shares one subscription, ignores stale data, and accepts removal', async () => {
    const stop = vi.fn(), one = vi.fn(), two = vi.fn();
    const subscribeMessage = vi.fn(async (_send: Send, _msg: object) => stop);
    const socket = { subscribeMessage };
    const feed = screenFeed(socket);
    const off = feed.watch(one), off2 = screenFeed(socket).watch(two);
    await Promise.resolve();
    expect(subscribeMessage).toHaveBeenCalledTimes(1);
    expect(subscribeMessage).toHaveBeenCalledWith(expect.any(Function), { type: 'mp_glass/screens/subscribe' });
    const send = subscribeMessage.mock.calls[0]![0];
    send({ revision: 1, screens });
    expect(feed.screens).toEqual(screens);
    expect(one).toHaveBeenCalledOnce();
    expect(two).toHaveBeenCalledOnce();
    off();
    expect(stop).not.toHaveBeenCalled();
    feed.accept({ revision: 3, screens: {} });
    send({ revision: 2, screens });
    send({ revision: 3, screens });
    expect(one).toHaveBeenCalledOnce();
    expect(two).toHaveBeenCalledTimes(2);
    expect(feed.screens).toEqual({});
    off2();
    expect(stop).toHaveBeenCalledOnce();
    send({ revision: 4, screens });
    expect(feed.screens).toEqual({});
    expect(screenFeed({}).screens).toBeUndefined();
  });

  it('tracks configuration and deployment changes independently of screen profiles', () => {
    const feed = screenFeed({}), update = vi.fn();
    const off = feed.watch(update);
    feed.accept({ revision: 1, screens });
    feed.accept({ revision: 1, screens, config_revision: 1, deployed: true });
    expect(feed.configRevision).toBe(1);
    feed.accept({ revision: 2, screens, config_revision: 1, deployed: false });
    expect(feed.deployed).toBe(false);
    feed.accept({ revision: 2, screens, config_revision: 1, deployed: true });
    feed.accept({ revision: 1, screens: {}, config_revision: 1, deployed: false });
    expect(feed.deployed).toBe(true);
    expect(feed.screens).toEqual(screens);
    expect(update).toHaveBeenCalledTimes(4);
    off();
  });

  it('releases pending subscriptions and ignores events from a detached page', async () => {
    const stop = vi.fn(), listener = vi.fn();
    const subscribeMessage = vi.fn(async (_send: Send) => stop);
    const feed = screenFeed({ subscribeMessage });
    feed.watch(listener)();
    const detach = feed.watch(listener);
    await Promise.resolve();
    expect(stop).toHaveBeenCalledOnce();
    subscribeMessage.mock.calls[0]![0]({ revision: 4, screens: {} });
    subscribeMessage.mock.calls[1]![0]({ revision: 2, screens });
    expect(feed.screens).toEqual(screens);
    expect(listener).toHaveBeenCalledOnce();
    detach();
    expect(stop).toHaveBeenCalledTimes(2);
  });

  it('retries an interrupted handshake, with no polling once subscribed', async () => {
    vi.useFakeTimers();
    try {
      const stop = vi.fn();
      const subscribeMessage = vi.fn(async () => stop).mockRejectedValueOnce(Error('offline'));
      const detach = screenFeed({ subscribeMessage }).watch(vi.fn());
      await vi.advanceTimersByTimeAsync(60000);
      expect(subscribeMessage).toHaveBeenCalledTimes(2);
      detach();
      expect(stop).toHaveBeenCalledOnce();
    } finally { vi.useRealTimers(); }
  });

  it('recovers when the server registers the Studio command after the first connection', async () => {
    vi.useFakeTimers();
    try {
      const stop = vi.fn();
      const subscribeMessage = vi.fn(async (send: Send) => { send({ revision: 3, screens }); return stop; })
        .mockRejectedValueOnce({ code: 'unknown_command' }).mockRejectedValueOnce({ code: 'not_loaded' });
      const feed = screenFeed({ subscribeMessage });
      const off = feed.watch(vi.fn());
      await vi.advanceTimersByTimeAsync(60000);
      expect(subscribeMessage).toHaveBeenCalledTimes(3);
      expect(feed.screens).toEqual(screens);
      off();
      expect(stop).toHaveBeenCalledOnce();
    } finally { vi.useRealTimers(); }
  });

  it('leaves a restored feed alone, replaces a silent one and stops watching on detach', async () => {
    vi.useFakeTimers();
    try {
      const stop = vi.fn();
      const subscribeMessage = vi.fn(async (send: Send) => { send({ revision: 1, screens }); return stop; });
      const socket = Object.assign(new EventTarget(), { subscribeMessage });
      const feed = screenFeed(socket);
      const off = feed.watch(vi.fn());
      const reconnect = () => {
        socket.dispatchEvent(new Event('disconnected'));
        socket.dispatchEvent(new Event('ready'));
        socket.dispatchEvent(new Event('reconnected'));
      };
      await Promise.resolve();
      const original = subscribeMessage.mock.calls[0]![0];
      reconnect();
      original({ revision: 1, screens });
      await vi.advanceTimersByTimeAsync(6000);
      expect(subscribeMessage).toHaveBeenCalledTimes(1);
      reconnect();
      await vi.advanceTimersByTimeAsync(6000);
      expect(subscribeMessage).toHaveBeenCalledTimes(2);
      expect(stop).toHaveBeenCalledOnce();
      original({ revision: 9, screens: {} });
      expect(feed.screens).toEqual(screens);
      reconnect();
      off();
      reconnect();
      await vi.advanceTimersByTimeAsync(60000);
      expect(subscribeMessage).toHaveBeenCalledTimes(2);
      expect(stop).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); }
  });

  it.each([['unauthorized', 1], ['unknown_command', 10]] as const)('bounds retries for %s', async (code, attempts) => {
    vi.useFakeTimers();
    try {
      const subscribeMessage = vi.fn().mockRejectedValue({ code });
      const off = screenFeed({ subscribeMessage }).watch(vi.fn());
      await vi.advanceTimersByTimeAsync(600000);
      expect(subscribeMessage).toHaveBeenCalledTimes(attempts);
      off();
    } finally { vi.useRealTimers(); }
  });
});
