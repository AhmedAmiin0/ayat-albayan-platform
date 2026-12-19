import { needsSeek, positionAt, type VideoState } from '../model';
import type { VideoPlayerPort } from './video-player.port';

/**
 * Puts the local player where the room is: the same second (within 2 s) and playing or paused
 * with it. Resolves false when the player may not start by itself (a tap is needed).
 */
export function followRoom(
  player: VideoPlayerPort,
  state: VideoState,
  now: number,
): Promise<boolean> {
  const target = positionAt(state, now);
  if (needsSeek(player.position(), target)) player.seek(target);
  if (!state.on && player.playing()) player.pause();
  return state.on && !player.playing() ? player.play() : Promise.resolve(true);
}
