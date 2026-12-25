import { describe, expect, it } from 'vitest';
import {
  courseChanges,
  type CourseTold,
} from '@/modules/teaching/booking/course-change/notices/course-change.notice-plan';

const by = (teacher: string, standInFor: string | null = null) => ({
  teacher_id: teacher,
  stand_in_for: standInFor,
});
const at = (day: number) => `2026-11-0${day}T14:00:00Z`;
/** Sunday is with B for A; Tuesday and Thursday are A's own; Friday is with B again. */
const MOVED = [
  { id: 'sun', starts_at: at(1), ...by('B', 'A') },
  { id: 'tue', starts_at: at(3), ...by('A') },
  { id: 'thu', starts_at: at(5), ...by('A') },
  { id: 'fri', starts_at: at(6), ...by('B', 'A') },
];

const told = (over: Partial<CourseTold> = {}): CourseTold => ({
  moved: MOVED,
  added: [{ id: 'mon', starts_at: at(2) }],
  actorId: 'pADMIN',
  studentIds: ['S1'],
  teacherChanged: false,
  teacherId: 'A',
  ...over,
});
/** The teachers' own news of a lesson that is off, by lesson. */
const off = (input: CourseTold) =>
  courseChanges(input, true).flatMap((change) =>
    change.kind === 'lesson_cancelled' ? [[change.lessonId, change.audience, change.actorId]] : [],
  );

describe('a course change that takes a stand-in’s lesson (docs/81 §5.7)', () => {
  it('a new teacher: the regular teacher and the stand-in, each once and for their own first', () => {
    expect(off(told({ teacherChanged: true, teacherId: 'C' }))).toEqual([
      ['sun', 'teacher', 'pADMIN'],
      ['tue', 'teacher', 'pADMIN'],
    ]);
  });

  it('in any order of the lessons', () => {
    const moved = [...MOVED].reverse();
    expect(off(told({ moved, teacherChanged: true, teacherId: 'C' })).map(([id]) => id)).toEqual([
      'sun',
      'tue',
    ]);
  });

  it('only the days change: the stand-in too, and the teacher hears the move alone', () => {
    const changes = courseChanges(told(), true);
    expect(changes.map((change) => change.kind)).toEqual([
      'lesson_rescheduled',
      'lesson_cancelled',
    ]);
    expect(off(told())).toEqual([['sun', 'teacher', 'pADMIN']]);
  });

  it('no start changes: still the stand-in, whose lesson is the regular teacher’s again', () => {
    const added = MOVED.map((lesson) => ({ id: `new-${lesson.id}`, starts_at: lesson.starts_at }));
    expect(courseChanges(told({ added }), true)).toHaveLength(1);
    expect(off(told({ added }))).toEqual([['sun', 'teacher', 'pADMIN']]);
  });

  it('the course goes to the stand-in: only the regular teacher loses it', () => {
    expect(off(told({ teacherChanged: true, teacherId: 'B' }))).toEqual([
      ['tue', 'teacher', 'pADMIN'],
    ]);
  });

  it('nobody stands in: another teacher’s single lesson tells no more than before', () => {
    const guest = [{ id: 'sun', starts_at: at(1), ...by('G') }, ...MOVED.slice(1, 3)];
    expect(off(told({ moved: guest }))).toEqual([]);
    expect(off(told({ moved: guest, teacherChanged: true, teacherId: 'C' }))).toEqual([
      ['sun', 'teacher', 'pADMIN'],
    ]);
  });
});
