import { isFamilySide, type JoinRole } from '@ab/schedule';
import type { VideoMessageType } from '@ab/shared/video';
import { isLeader } from '../../mushaf/model';
import type { VideoInput, VideoState } from './video.types';

type Role = JoinRole | null;
type Rule = (input: Pick<VideoInput, 'msg' | 'from'>, state: VideoState) => boolean;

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
// A family seat's sync is only ever an answer to this viewer's own sync-request (a reloaded
// teacher with no other leader in the room); unprompted, it could grant itself the permission.
const syncs: Rule = ({ from }, state) =>
  isLeader(from.role) || (isFamilySide(from.role) && state.awaiting);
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
export const mayApply = (input: Pick<VideoInput, 'msg' | 'from'>, state: VideoState): boolean =>
  RULES[input.msg.t](input, state);
