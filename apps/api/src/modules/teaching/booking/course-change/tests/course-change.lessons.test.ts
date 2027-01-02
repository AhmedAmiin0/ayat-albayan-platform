import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CourseLessonRepo } from '@/modules/teaching/booking/course-change/course-change.lessons';

describe('CourseLessonRepo.openFrom: the lessons a course change moves', () => {
  const row = (id: string, status: 'draft' | 'submitted') => ({
    id,
    status: 'scheduled',
    rule_id: 'r1',
    starts_at: '2026-10-05T14:00:00Z',
    lesson_students: [{ student_id: 's1', report: { status } }],
  });

  it('leaves the one of today that already holds a sent report', async () => {
    const { db } = fakeDb({ lessons: [{ data: [row('a', 'submitted'), row('b', 'draft')] }] });
    const open = await new CourseLessonRepo(db).openFrom(['r1'], new Date('2026-10-05T00:00:00Z'));
    expect(open.map((l) => l.id)).toEqual(['b']);
  });
});
