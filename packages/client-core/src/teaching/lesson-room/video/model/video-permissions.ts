import type { JoinRole } from '@ab/schedule';
import type { VideoMessageType } from '@ab/shared/video';
import { isLeader } from '../../mushaf/model';
import type { VideoInput, VideoState } from './video.types';

type Role = JoinRole | null;
type Rule = (input: Omit<VideoInput, 'now'>, state: VideoState) => boolean;

/** A guest (a lesson link) and a guardian (a family-app login) sit on the student's side. */
const FAMILY: ReadonlySet<Role> = new Set<Role>(['guest', 'guardian']);

export const isFamilySide = (role: Role): boolean => FAMILY.has(role);

const allowedStudent = (role: Role, state: VideoState): boolean =>
  isFamilySide(role) && state.studentPerm;

/** Leaders always; the family side while allowed, and only on its own video. */
export const mayControl = (from: VideoInput['from'], state: VideoState): boolean =>
  isLeader(from.role) ||
  (allowedStudent(from.role, state) && state.source !== null && state.owner === from.identity);

const mayOpen: Rule = ({ from }, state) =>
  isLeader(from.role) ||
  (allowedStudent(from.role, state) && (state.source === null || state.owner === from.identity));

const controls: Rule = ({ from }, state) => mayControl(from, state);
// Once the opener left, the leaders keep the room in time.
const theOwner: Rule = ({ from }, state) =>
  state.owner === null
    ? isLeader(from.role)
    : from.identity === state.owner && (isLeader(from.role) || allowedStudent(from.role, state));
const leaders: Rule = ({ from }) => isLeader(from.role);
// A family seat that opened the video answers a reloaded teacher; only an empty stage takes
// its word, and only while it says the permission is on.
const syncs: Rule = ({ from, msg }, state) =>
  isLeader(from.role) ||
  (isFamilySide(from.role) && state.source === null && msg.t === 'sync' && msg.st);
const anyone: Rule = () => true;

const RULES: Readonly<Record<VideoMessageType, Rule>> = {
  open: mayOpen,
  play: controls,
  pause: controls,
  seek: controls,
  stop: controls,
  tick: theOwner,
  perm: leaders,
  sync: syncs,
  'sync-request': anyone,
};

/**
 * May this message change the video? Decided by every receiver from the sender's token role,
 * and by the sender before its own optimistic apply.
 */
export const mayApply = (input: Omit<VideoInput, 'now'>, state: VideoState): boolean =>
  RULES[input.msg.t](input, state);
