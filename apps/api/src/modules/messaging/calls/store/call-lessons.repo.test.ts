import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CallLessonsRepo } from './call-lessons.repo';

const NOW = new Date('2026-12-18T10:00:00.000Z');
const PHONE = '+201001234567';

describe('CallLessonsRepo.lessonsNear', () => {
  it("the teacher's held lessons with this number's students, from now to a day ahead", async () => {
    const lesson = {
      ...{ starts_at: '2026-12-18T10:10:00Z', ends_at: '2026-12-18T10:55:00Z' },
      ...{ room_opened_at: null, people: [{ student: { guardian: { phones: [] } } }] },
    };
    const f = fakeDb({ lessons: [{ data: [lesson] }] });
    const found = await new CallLessonsRepo(f.db).lessonsNear({ teacherId: 't1', phone: PHONE, now: NOW });
    expect(found).toEqual([
      { starts_at: lesson.starts_at, ends_at: lesson.ends_at, room_opened_at: null },
    ]);
    const eqs = f.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(eqs).toEqual([
      ['teacher_id', 't1'],
      ['people.student.guardian.phones.phone_e164', PHONE],
    ]);
    expect(f.argsOf('lessons', 'gte')).toEqual(['ends_at', NOW.toISOString()]);
    expect(f.argsOf('lessons', 'lte')).toEqual(['starts_at', '2026-12-19T10:00:00.000Z']);
    expect(f.argsOf('lessons', 'limit')?.[0]).toBeGreaterThan(0);
  });
});
