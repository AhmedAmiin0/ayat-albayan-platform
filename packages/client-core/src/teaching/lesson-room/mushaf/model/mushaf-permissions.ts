import type { JoinRole } from '@ab/schedule';
import type { MushafMessageType } from '@ab/shared/mushaf';
import type { MushafState } from './mushaf.types';

type Role = JoinRole | null;
type Rule = (role: Role, state: MushafState) => boolean;

const LEADERS: ReadonlySet<Role> = new Set<Role>(['teacher', 'admin']);
const STUDENTS: ReadonlySet<Role> = new Set<Role>(['guest']);

/** The teacher and an admin lead the page (docs/73 «The teacher leads»). */
export const isLeader = (role: Role): boolean => LEADERS.has(role);

export const isStudent = (role: Role): boolean => STUDENTS.has(role);

const SILENT: ReadonlySet<Role> = new Set<Role>(['guardian']);

/** A guardian's token may not publish data (docs/73), so LiveKit never carries their packets. */
export const publishesData = (role: Role): boolean => !SILENT.has(role);

const leaders: Rule = (role) => isLeader(role);
const leadersOrAllowedStudents: Rule = (role, state) =>
  isLeader(role) || (isStudent(role) && state.studentPerm);
// Asking for the page changes nothing, and the answer only repeats what the room already hears,
// so anyone in the room may ask: a guardian who joins late must see the marks too.
const anyone: Rule = () => true;

const RULES: Readonly<Record<MushafMessageType, Rule>> = {
  open: leaders,
  goto: leaders,
  follow: leaders,
  mark: leaders,
  unmark: leaders,
  perm: leaders,
  sync: leaders,
  point: leadersOrAllowedStudents,
  shade: leadersOrAllowedStudents,
  'sync-request': anyone,
};

/**
 * May a message of `type` from a sender with this token role change the page? Decided by every
 * receiver, and by the sender before its own optimistic apply.
 */
export const mayApply = (type: MushafMessageType, role: Role, state: MushafState): boolean =>
  RULES[type](role, state);
