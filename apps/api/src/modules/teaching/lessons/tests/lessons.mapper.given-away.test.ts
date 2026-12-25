import type { LessonView } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import type { Role } from '@/common/auth/verify-token';
import { lessonRow, OTHER_TEACHER_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { toLessonView } from '@/modules/teaching/lessons/lessons.mapper';
import { LESSON_SELECT, type LessonRow } from '@/modules/teaching/lessons/store/lesson-row';

const AT = '2026-10-04T14:00:00+00:00';
const next = { starts_at: '2026-10-04 14:00:00+00', teacher_id: OTHER_TEACHER_ID };
const HELD_FOR_HER = { ...next, stand_in_for: TEACHER_ID };

const closed = (over: Partial<LessonRow> = {}) =>
  lessonRow({ status: 'rescheduled', starts_at: AT, cancel_reason: 'سبب مكتوب', ...over });
const seen = (row: LessonRow, role: Role = 'teacher'): LessonView =>
  toLessonView(row, { role, seq: new Map() });

describe('toLessonView: a lesson a stand-in holds (docs/81 §5.7)', () => {
  it('is marked, and the teacher never reads why', () => {
    const row = closed({ moved_to: [HELD_FOR_HER] });
    expect(seen(row)).toMatchObject({ given_to_stand_in: true, cancel_reason: null });
    expect(seen(row, 'admin')).toMatchObject({
      given_to_stand_in: true,
      cancel_reason: 'سبب مكتوب',
    });
  });

  it('the stand-in reads the same once the lesson goes back to its teacher', () => {
    const back = { starts_at: AT, teacher_id: TEACHER_ID, stand_in_for: null };
    const mine = { teacher_id: OTHER_TEACHER_ID, stand_in_for: TEACHER_ID, moved_to: [back] };
    expect(seen(closed(mine)).given_to_stand_in).toBe(true);
  });

  it('stays so when only the hour of the stand-in’s lesson is corrected', () => {
    const later = { ...HELD_FOR_HER, starts_at: '2026-10-04T14:30:00+00:00' };
    expect(seen(closed({ moved_to: [later] }))).toMatchObject({
      given_to_stand_in: true,
      cancel_reason: null,
    });
  });

  it.each<[string, Partial<LessonRow>]>([
    ['the same teacher', { moved_to: [{ ...HELD_FOR_HER, teacher_id: TEACHER_ID }] }],
    ['a teacher of before the part, who stands in for nobody', { moved_to: [next] }],
    ['nothing followed', { moved_to: [] }],
    ['still open', { status: 'scheduled', moved_to: [HELD_FOR_HER] }],
  ])('%s: exactly what it was', (_name, over) => {
    const view = seen(closed(over));
    expect(view).not.toHaveProperty('given_to_stand_in');
    expect(view.cancel_reason).toBe('سبب مكتوب');
  });

  it('comes with the lesson itself, in one read for every row', () => {
    expect(LESSON_SELECT).toContain(
      'moved_to:lessons!rescheduled_from_id(teacher_id, stand_in_for)',
    );
  });
});
