import { describe, expect, it } from 'vitest';
import { aMushafState, STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { dropPointer } from '../mushaf-handlers';
import { reduce } from '../mushaf-reducer';

const busy = aMushafState()
  .opened(2)
  .studentsAllowed()
  .shaded('2:6')
  .pointed('student-1', '2:6:1')
  .pointed('student-2', '2:6:2')
  .pointed('teacher-1', '2:6:3', true)
  .build();

describe('mushaf pointers', () => {
  it('turning student permission off clears every student pointer, not the shading', () => {
    const next = reduce(busy, { msg: { t: 'perm', student: false }, from: TEACHER });
    expect(next.pointers).toEqual({ 'teacher-1': { w: '2:6:3', lead: true } });
    expect(next.shades).toEqual({ '2:6': true });
  });

  it('turning it off when no student points keeps the pointers record', () => {
    const quiet = aMushafState().studentsAllowed().pointed('teacher-1', '2:6:3', true).build();
    const next = reduce(quiet, { msg: { t: 'perm', student: false }, from: TEACHER });
    expect(next.pointers).toBe(quiet.pointers);
  });

  it('a sync that turns permission off clears student pointers too', () => {
    const sync = { t: 'sync', first: true, on: true, p: 2, f: false, st: false, m: [], sh: ['2:6'] };
    const next = reduce(busy, { msg: { ...sync, t: 'sync' } as const, from: TEACHER });
    expect(Object.keys(next.pointers)).toEqual(['teacher-1']);
  });

  it('a participant who leaves takes their pointer with them', () => {
    expect(dropPointer(busy, 'student-2').pointers).not.toHaveProperty('student-2');
    expect(dropPointer(busy, 'nobody')).toBe(busy);
    expect(reduce(busy, { msg: { t: 'point', w: null }, from: STUDENT }).pointers).not.toHaveProperty(
      'student-1',
    );
  });
});
