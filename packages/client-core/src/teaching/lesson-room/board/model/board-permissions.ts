import { isFamilySide, type JoinRole } from '@ab/schedule';
import type { BoardPerms, Drawer } from './board.types';

type Role = JoinRole | null;

const STAFF: ReadonlySet<Role> = new Set<Role>(['teacher', 'admin', 'assistant']);
const LEADERS: ReadonlySet<Role> = new Set<Role>(['teacher', 'admin']);

/** Opens, closes and clears the board for everyone, and lets one person draw. */
export const canManageBoard = (role: Role): boolean => STAFF.has(role);

/** Letting every student draw is the teacher's or an admin's call. */
export const canAllowStudents = (role: Role): boolean => LEADERS.has(role);

const allowedFamily = (who: Drawer, perms: BoardPerms): boolean =>
  isFamilySide(who.role) && (perms.studentsCanDraw || perms.allowed.includes(who.identity));

/**
 * The staff always; the family side (a link guest, a guardian) when every student may or this
 * one was allowed by identity; sales and an unknown role never (docs/78 Part 4).
 */
export const canDraw = (who: Drawer, perms: BoardPerms): boolean =>
  canManageBoard(who.role) || allowedFamily(who, perms);
