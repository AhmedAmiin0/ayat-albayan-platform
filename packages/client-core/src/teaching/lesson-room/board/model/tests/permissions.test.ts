import { JOIN_ROLES, type JoinRole } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { canAllowStudents, canDraw, canManageBoard, type BoardPerms } from '..';

const off: BoardPerms = { studentsCanDraw: false, allowed: [] };
const all: BoardPerms = { studentsCanDraw: true, allowed: [] };
const byName: BoardPerms = { studentsCanDraw: false, allowed: ['me'] };
const draws = (role: JoinRole | null, perms: BoardPerms) =>
  canDraw({ identity: 'me', role }, perms);

/** Who draws with every student off, every student on, and only this one allowed by name. */
const TABLE: Record<JoinRole, [boolean, boolean, boolean]> = {
  teacher: [true, true, true],
  admin: [true, true, true],
  assistant: [true, true, true],
  guest: [false, true, true],
  guardian: [false, true, true],
  sales: [false, false, false],
};

describe('board permissions', () => {
  it('draws by role: staff always, the family side when allowed, sales never', () => {
    for (const role of JOIN_ROLES) {
      expect([draws(role, off), draws(role, all), draws(role, byName)]).toEqual(TABLE[role]);
    }
  });

  it('an unknown role never draws', () => {
    expect(draws(null, all)).toBe(false);
  });

  it('a guardian allowed by name draws; another family seat still does not', () => {
    const one = { studentsCanDraw: false, allowed: ['g1'] };
    expect(canDraw({ identity: 'g1', role: 'guardian' }, one)).toBe(true);
    expect(canDraw({ identity: 'g2', role: 'guardian' }, one)).toBe(false);
    expect(canDraw({ identity: 'g2', role: 'guest' }, one)).toBe(false);
  });

  it('the staff manage the board; only teacher and admin let every student draw', () => {
    expect(canManageBoard('assistant')).toBe(true);
    expect(canManageBoard('guest')).toBe(false);
    expect(canManageBoard('guardian')).toBe(false);
    expect(canManageBoard(null)).toBe(false);
    expect(canAllowStudents('teacher')).toBe(true);
    expect(canAllowStudents('admin')).toBe(true);
    expect(canAllowStudents('assistant')).toBe(false);
    expect(canAllowStudents('guardian')).toBe(false);
  });
});
