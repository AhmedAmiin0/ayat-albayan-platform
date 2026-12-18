import { describe, expect, it, vi } from 'vitest';
import { followRoom, initialVideoState, type VideoPlayerPort } from '../..';

const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };

function player(at: { pos: number; playing: boolean; plays?: boolean }) {
  const port: VideoPlayerPort = {
    play: vi.fn(() => Promise.resolve(at.plays ?? true)),
    pause: vi.fn(),
    seek: vi.fn(),
    position: () => at.pos,
    playing: () => at.playing,
  };
  return port;
}

const room = (on: boolean, pos: number) => ({ ...initialVideoState(), source: YT, on, pos, at: 0 });

describe('followRoom', () => {
  it('plays a paused player and seeks it to where the room is', async () => {
    const p = player({ pos: 0, playing: false });
    await expect(followRoom(p, room(true, 30), 5_000)).resolves.toBe(true);
    expect(p.seek).toHaveBeenCalledWith(35);
    expect(p.play).toHaveBeenCalledOnce();
  });

  it('pauses a playing player; leaves one within 2 s alone', async () => {
    const p = player({ pos: 31, playing: true });
    await followRoom(p, room(false, 30), 0);
    expect(p.pause).toHaveBeenCalledOnce();
    expect(p.seek).not.toHaveBeenCalled();
  });

  it('does nothing to a player already in step', async () => {
    const p = player({ pos: 31, playing: true });
    await followRoom(p, room(true, 30), 0);
    expect(p.play).not.toHaveBeenCalled();
    expect(p.pause).not.toHaveBeenCalled();
    expect(p.seek).not.toHaveBeenCalled();
  });

  it('says so when the browser blocks playing with sound', async () => {
    const p = player({ pos: 0, playing: false, plays: false });
    await expect(followRoom(p, room(true, 0), 0)).resolves.toBe(false);
  });
});
