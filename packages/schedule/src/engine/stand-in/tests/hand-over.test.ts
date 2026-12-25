import type { LessonStatus } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { givenToStandIn, isHandOver } from '../hand-over';

const own = { teacher_id: 'regular', stand_in_for: null };
const stoodIn = { teacher_id: 'stand-in', stand_in_for: 'regular' };
const another = { teacher_id: 'another', stand_in_for: 'regular' };
const course = { teacher_id: 'another' };
const closed = (status: LessonStatus, moved_to?: (typeof own | typeof stoodIn)[]) =>
  givenToStandIn({ ...own, status, ...(moved_to ? { moved_to } : {}) });

describe('a lesson that somebody else holds (docs/81 §5.7)', () => {
  it('goes to a stand-in, back to the regular teacher, or on to another stand-in', () => {
    expect(isHandOver(own, stoodIn)).toBe(true);
    expect(isHandOver(stoodIn, own)).toBe(true);
    expect(isHandOver(stoodIn, another)).toBe(true);
  });

  it('is a move while the teacher stays, or when nobody stands in', () => {
    expect(isHandOver(stoodIn, stoodIn)).toBe(false);
    expect(isHandOver(own, course)).toBe(false);
  });

  it('is given away once the lesson is closed for it, and only then', () => {
    expect(closed('rescheduled', [stoodIn])).toBe(true);
    expect(closed('cancelled_by_admin', [stoodIn])).toBe(false);
    expect(closed('rescheduled', [own])).toBe(false);
    expect(closed('rescheduled')).toBe(false);
  });
});
