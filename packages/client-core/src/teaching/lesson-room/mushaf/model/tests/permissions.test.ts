import type { JoinRole } from '@ab/schedule';
import type { MushafMessage, MushafMessageType } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { aMushafState, ASSISTANT, NOBODY, STUDENT } from '../../testing/mushaf-state.builder';
import { isLeader, isStudent, mayApply, publishesData } from '../mushaf-permissions';
import { reduce } from '../mushaf-reducer';

const TYPES: MushafMessageType[] = [
  'open',
  'goto',
  'follow',
  'mark',
  'unmark',
  'perm',
  'sync',
  'point',
  'shade',
  'sync-request',
];
const closed = aMushafState().build();
const allowed = aMushafState().studentsAllowed().build();
const may = (role: JoinRole | null, state = closed) =>
  TYPES.filter((t) => mayApply(t, role, state));

describe('mushaf permissions', () => {
  it('lets leaders send everything', () => {
    expect(may('teacher')).toEqual(TYPES);
    expect(may('admin')).toEqual(TYPES);
  });

  it('lets a student point and shade only when allowed, and always ask', () => {
    expect(may('guest')).toEqual(['sync-request']);
    expect(may('guest', allowed)).toEqual(['point', 'shade', 'sync-request']);
  });

  it('lets other roles only ask for the page', () => {
    (['assistant', 'sales', null] as const).forEach((role) => {
      expect(may(role, allowed)).toEqual(['sync-request']);
    });
  });

  it('names leaders and students', () => {
    expect([isLeader('teacher'), isLeader('admin'), isLeader('guest'), isLeader(null)]).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect([isStudent('guest'), isStudent('teacher'), isStudent(null)]).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('drops in the reducer what the sender may not send', () => {
    const marks: MushafMessage = { t: 'mark', w: '1:1:1', k: 'mistake' };
    [STUDENT, ASSISTANT, NOBODY].forEach((from) => {
      expect(reduce(allowed, { msg: marks, from })).toBe(allowed);
      expect(reduce(closed, { msg: { t: 'point', w: '1:1:1' }, from })).toBe(closed);
    });
  });

  it('applies an allowed student point as a non-leader pointer', () => {
    const next = reduce(allowed, { msg: { t: 'point', w: '1:1:1' }, from: STUDENT });
    expect(next.pointers).toEqual({ [STUDENT.identity]: { w: '1:1:1', lead: false } });
    expect(next.lastMark).toBeNull();
  });

  it("knows a guardian's token publishes no data, and everyone else's does", () => {
    expect(publishesData('guardian')).toBe(false);
    (['teacher', 'admin', 'guest', 'sales'] as const).forEach((r) => {
      expect(publishesData(r)).toBe(true);
    });
  });
});
