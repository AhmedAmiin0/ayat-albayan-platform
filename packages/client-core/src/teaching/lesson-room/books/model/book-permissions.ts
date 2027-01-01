import { isFamilySide, type JoinRole } from '@ab/schedule';
import type { BookMessageType } from '@ab/shared';
import { isLeader } from '../../mushaf';
import type { BookState } from './book.types';

type Role = JoinRole | null;
type Rule = (role: Role, state: BookState) => boolean;

const leaders: Rule = (role) => isLeader(role);
// The book's student switch covers the whole family side (a link guest and a guardian login);
// the mushaf keeps its guest-only rule (docs/78 «Who may do what»).
const leadersOrAllowedStudents: Rule = (role, state) =>
  isLeader(role) || (isFamilySide(role) && state.studentPerm);
// Asking for the page changes nothing, so anyone in the room may ask (docs/73's rule).
const anyone: Rule = () => true;

const RULES: Readonly<Record<BookMessageType, Rule>> = {
  open: leaders,
  close: leaders,
  goto: leaders,
  perm: leaders,
  sync: leaders,
  mark: leadersOrAllowedStudents,
  unmark: leadersOrAllowedStudents,
  wmark: leadersOrAllowedStudents,
  hl: leadersOrAllowedStudents,
  unhl: leadersOrAllowedStudents,
  point: leadersOrAllowedStudents,
  'sync-request': anyone,
};

/**
 * May a message of `type` from a sender with this token role change the book page? Decided by
 * every receiver, and by the sender before its own optimistic apply (docs/74 «In the room»).
 */
export const mayApplyBook = (type: BookMessageType, role: Role, state: BookState): boolean =>
  RULES[type](role, state);
