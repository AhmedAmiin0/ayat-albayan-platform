import type { VideoMessageOf } from '@ab/shared/video';
import { isLeader } from '../../mushaf/model';
import { initialVideoState, needsSeek, positionAt } from './video-state';
import type { VideoSender, VideoState } from './video.types';

interface At {
  from: VideoSender;
  now: number;
  leadsHere?: boolean | undefined;
}

/** Only a leader's word sets a leader's permission; a family answer keeps what this leader had. */
const permFrom = (state: VideoState, msg: VideoMessageOf<'sync'>, at: At): boolean =>
  isLeader(at.from.role) || at.leadsHere !== true ? msg.st : state.studentPerm;

/** The video playing (or paused) at `pos` from `now`; the same state when nothing moves. */
function moveTo(state: VideoState, next: { on: boolean; pos: number; now: number }): VideoState {
  const same = state.on === next.on && !needsSeek(positionAt(state, next.now), next.pos);
  return same ? state : { ...state, on: next.on, pos: next.pos, at: next.now };
}

export function open(state: VideoState, msg: VideoMessageOf<'open'>, at: At): VideoState {
  const owner = { owner: at.from.identity, ownerLeads: isLeader(at.from.role) };
  return { ...state, ...owner, source: msg.s, on: true, pos: msg.pos, at: at.now };
}

export const play = (state: VideoState, msg: VideoMessageOf<'play'>, at: At): VideoState =>
  moveTo(state, { on: true, pos: msg.pos, now: at.now });

export const pause = (state: VideoState, msg: VideoMessageOf<'pause'>, at: At): VideoState =>
  moveTo(state, { on: false, pos: msg.pos, now: at.now });

export const seek = (state: VideoState, msg: VideoMessageOf<'seek'>, at: At): VideoState =>
  moveTo(state, { on: state.on, pos: msg.pos, now: at.now });

export const tick = (state: VideoState, msg: VideoMessageOf<'tick'>, at: At): VideoState =>
  moveTo(state, { on: msg.on, pos: msg.pos, now: at.now });

export const stop = (state: VideoState): VideoState =>
  state.source === null ? state : initialVideoState(state.studentPerm);

/** Turning the permission off takes a student's video off the stage at once. */
export function perm(state: VideoState, msg: VideoMessageOf<'perm'>): VideoState {
  if (state.studentPerm === msg.student) return state;
  const next = { ...state, studentPerm: msg.student };
  const studentVideo = next.source !== null && !next.ownerLeads;
  return !msg.student && studentVideo ? stop(next) : next;
}

/** A late joiner (or a reloaded leader) takes the room's video from whoever answered. */
export function sync(state: VideoState, msg: VideoMessageOf<'sync'>, at: At): VideoState {
  const studentPerm = permFrom(state, msg, at);
  if (msg.s === null) return initialVideoState(studentPerm);
  const owner = { owner: at.from.identity, ownerLeads: isLeader(at.from.role) };
  const playing = { source: msg.s, on: msg.on, pos: msg.pos, at: at.now };
  return { ...state, ...owner, ...playing, studentPerm, awaiting: false };
}

/** The opener left: the video stays, and the room's leaders hold it from now on. */
export function ownerLeft(state: VideoState, identity: string): VideoState {
  if (state.owner !== identity) return state;
  return { ...state, owner: null, ownerLeads: true };
}
