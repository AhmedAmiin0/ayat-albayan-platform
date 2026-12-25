import { LESSON_STATUSES, type LessonStatus } from '@ab/catalog';
import { lessonViewListSchema, type LessonView } from '@ab/schedule';
import { COURSE_PAUSE_REASON } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { lessonRow, STUDENT_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { toLessonView } from '@/modules/teaching/lessons/lessons.mapper';
import { lessonForTeacher } from '@/modules/teaching/lessons/store/lesson-for-teacher';
import type { LessonRow } from '@/modules/teaching/lessons/store/lesson-row';

// Synthetic values only (the repo is public).
const TYPED = 'سفر، وللتواصل 0100 000 0123';
const READ = 'سفر، وللتواصل •••';
const MOVED = 'أعتذر، نعوضها 16/12/2026 5 م';
const MEETING = 'انقطع النت، نكمل على https://zoom.us/j/81234567890?pwd=abc';
const AT = { starts_at: '2026-10-04T14:00:00Z', ends_at: '2026-10-04T14:45:00Z' };
const CLASH = {
  kind: 'student_busy',
  studentId: STUDENT_ID,
  startsAt: AT.starts_at,
  endsAt: AT.ends_at,
};
const PROPOSAL = {
  id: '00000000-0000-4000-8000-0000000000f1',
  status: 'pending',
  proposed_starts_at: '2026-10-05T14:00:00Z',
  note: TYPED,
  created_at: '2026-10-03T10:00:00Z',
} as LessonRow['proposals'][number];

const view = (over: Partial<LessonRow> = {}): LessonView =>
  toLessonView(lessonRow(over), { role: 'teacher', seq: new Map() });
const reasonOf = (status: LessonStatus, cancel_reason: string | null): string | null =>
  lessonForTeacher(view({ status, cancel_reason })).cancel_reason;

/** The statuses whose text she reads; an admin's text can carry money. */
const READABLE: ReadonlySet<LessonStatus> = new Set([
  'cancelled_by_teacher',
  'rescheduled',
  'excused',
]);

describe('lessonForTeacher: what a teacher may read of a lesson', () => {
  it.each(LESSON_STATUSES.filter((s) => READABLE.has(s)))(
    '%s: the reason as written, without the number in it',
    (status) => {
      expect(reasonOf(status, TYPED)).toBe(READ);
      expect(reasonOf(status, MOVED)).toBe(MOVED);
      expect(reasonOf(status, MEETING)).toBe(MEETING);
      expect(reasonOf(status, null)).toBeNull();
    },
  );

  it.each(LESSON_STATUSES.filter((s) => !READABLE.has(s)))('%s: no reason', (status) => {
    expect(reasonOf(status, TYPED)).toBeNull();
  });

  it('cancelled by an admin for a pause of the course: she reads that it is a pause', () => {
    expect(reasonOf('cancelled_by_admin', COURSE_PAUSE_REASON)).toBe(COURSE_PAUSE_REASON);
    expect(reasonOf('completed', COURSE_PAUSE_REASON)).toBeNull();
  });

  it('no override reason and no stored clash: both are the admin’s own notes', () => {
    const stored = view({ override_reason: 'دفعت 500', conflicts: [CLASH] });
    expect(stored.override_reason).toBe('دفعت 500');
    expect(stored.conflicts).toHaveLength(1);
    expect(lessonForTeacher(stored)).toMatchObject({ override_reason: null, conflicts: [] });
  });

  it('a move request keeps its time and loses the number in its note', () => {
    const before = view({ proposals: [PROPOSAL] });
    expect(before.pending_proposal?.note).toBe(TYPED);
    expect(lessonForTeacher(before).pending_proposal).toEqual({
      ...before.pending_proposal,
      note: READ,
    });
    for (const note of [null, MEETING]) {
      const kept = view({ proposals: [{ ...PROPOSAL, note }] });
      expect(lessonForTeacher(kept).pending_proposal).toEqual(kept.pending_proposal);
    }
  });

  it('nothing else changes, and the answer still fits the contract', () => {
    const plain = view();
    expect(lessonForTeacher(plain)).toEqual(plain);
    const all = LESSON_STATUSES.map((status) =>
      lessonForTeacher(view({ status, cancel_reason: TYPED, proposals: [PROPOSAL] })),
    );
    expect(lessonViewListSchema.parse(all)).toEqual(all);
  });
});
