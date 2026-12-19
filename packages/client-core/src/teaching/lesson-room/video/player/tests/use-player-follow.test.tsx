// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createVideoStore, usePlayerFollow, type VideoPlayerPort } from '../..';

const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };

function fakePlayer(plays = true) {
  const at = { pos: 0, on: false };
  const port: VideoPlayerPort = {
    play: vi.fn(() => {
      at.on = plays;
      return Promise.resolve(plays);
    }),
    pause: vi.fn(() => void (at.on = false)),
    seek: vi.fn((s: number) => void (at.pos = s)),
    position: () => at.pos,
    playing: () => at.on,
  };
  return port;
}

describe('usePlayerFollow', () => {
  it('starts the player with the room and gives the ticks its real position', async () => {
    const video = createVideoStore({ identity: 't', role: 'teacher' }, () => 0);
    video.open(YT);
    const player = fakePlayer();
    renderHook(() => usePlayerFollow(video, player));
    await waitFor(() => expect(player.play).toHaveBeenCalled());
    player.seek(33);
    expect(video.position()).toBe(33);
  });

  it('a controller’s own pause pauses the room', () => {
    const video = createVideoStore({ identity: 't', role: 'teacher' }, () => 0);
    video.open(YT);
    const { result } = renderHook(() => usePlayerFollow(video, fakePlayer()));
    act(() => result.current.events.onPause(4));
    expect(video.state.getState()).toMatchObject({ on: false, pos: 4 });
  });

  it('a student’s own pause snaps back to the room', async () => {
    const video = createVideoStore({ identity: 'g', role: 'guest' }, () => 0);
    video.receive({ t: 'open', s: YT, pos: 0 }, { identity: 't', role: 'teacher' });
    const player = fakePlayer();
    const { result } = renderHook(() => usePlayerFollow(video, player));
    await waitFor(() => expect(player.play).toHaveBeenCalledOnce());
    player.pause();
    act(() => result.current.events.onPause(0));
    await waitFor(() => expect(player.play).toHaveBeenCalledTimes(2));
    expect(video.state.getState().on).toBe(true);
  });

  it('asks for a tap while the platform blocks playing', async () => {
    const video = createVideoStore({ identity: 't', role: 'teacher' }, () => 0);
    video.open(YT);
    const { result } = renderHook(() => usePlayerFollow(video, fakePlayer(false)));
    await waitFor(() => expect(result.current.blocked).toBe(true));
  });
});
