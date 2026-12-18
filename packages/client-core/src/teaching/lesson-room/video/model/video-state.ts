import { VIDEO_POSITION_MAX } from '@ab/shared/video';
import type { VideoState } from './video.types';

/** A receiver further off than this from the leader's position seeks (docs/78 Part 2). */
export const DRIFT_MAX_S = 2;
/** The opener tells the room where it is this often while playing. */
export const TICK_MS = 10_000;
/** A viewer that asked for the video and heard nothing by then clears its stage. */
export const SYNC_WAIT_MS = 5_000;

export const initialVideoState = (studentPerm = false): VideoState => ({
  source: null,
  on: false,
  pos: 0,
  at: 0,
  owner: null,
  ownerLeads: false,
  studentPerm,
  awaiting: false,
});

/** Where the video is at the local clock reading `now` (ms). */
export function positionAt(state: VideoState, now: number): number {
  const run = state.on ? Math.max(0, now - state.at) / 1000 : 0;
  return Math.min(VIDEO_POSITION_MAX, state.pos + run);
}

/** A player this far from where the room is must seek. */
export const needsSeek = (local: number, remote: number): boolean =>
  Math.abs(local - remote) > DRIFT_MAX_S;
