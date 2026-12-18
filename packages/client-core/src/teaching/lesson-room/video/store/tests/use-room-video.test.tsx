// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createVideoStore, useRoomVideo, useVideoOpen } from '../..';

const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };

describe('useRoomVideo', () => {
  it('a leader may open and control; the view follows the store', () => {
    const store = createVideoStore({ identity: 't', role: 'teacher' }, () => 0);
    const { result } = renderHook(() => useRoomVideo(store));
    expect(result.current).toMatchObject({ source: null, canOpen: true, canControl: true });
    act(() => result.current.open(YT));
    expect(result.current).toMatchObject({ source: YT, playing: true, pos: 0 });
    act(() => result.current.pause(4.04));
    expect(result.current).toMatchObject({ playing: false, pos: 4 });
  });

  it('a student without the permission may do nothing', () => {
    const store = createVideoStore({ identity: 'g', role: 'guest' }, () => 0);
    const { result } = renderHook(() => useRoomVideo(store));
    expect(result.current).toMatchObject({ canOpen: false, canControl: false });
    act(() => result.current.open(YT));
    expect(result.current.source).toBeNull();
  });

  it('the probe gives the player’s real position, else the estimate', () => {
    let now = 0;
    const store = createVideoStore({ identity: 't', role: 'teacher' }, () => now);
    store.open(YT);
    now = 5_000;
    expect(store.position()).toBe(5);
    store.setProbe(() => 4.2);
    expect(store.position()).toBe(4.2);
    store.setProbe(null);
    expect(store.position()).toBe(5);
  });
});

describe('useVideoOpen', () => {
  it('is true while a video is on the stage', () => {
    const store = createVideoStore({ identity: 't', role: 'teacher' }, () => 0);
    const { result } = renderHook(() => useVideoOpen(store));
    expect(result.current).toBe(false);
    act(() => store.open(YT));
    expect(result.current).toBe(true);
    act(() => store.stop());
    expect(result.current).toBe(false);
  });
});
