import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { Db } from '@/common/db/db.module';
import { readerOf } from '@/common/settings/settings.fakes';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { StudentLinkRepo } from '@/modules/teaching/classroom/student-link/student-link.repo';

const DUPLICATE = { status: 409, body: { message: 'duplicate' } };
const FAILED = { status: 500, body: 'db error XX000: boom' };
const repo = (db: Db) => new StudentLinkRepo(db, readerOf(ClassroomSettings));

describe('StudentLinkRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(repo(db).student('s1'))).toEqual(DUPLICATE);
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(repo(db).student('s1'))).toEqual(FAILED);
  });
});

describe('StudentLinkRepo.lessonsAhead: the statuses it reads', () => {
  const NOW = new Date('2026-10-05T17:00:00Z');
  const statusesOf = (f: ReturnType<typeof fakeDb>): unknown =>
    f.calls.find((c) => c.method === 'in' && c.args[0] === 'status')?.args[1];

  it('open lessons (scheduled, confirmed) by default', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    expect(await repo(f.db).lessonsAhead('s1', NOW)).toEqual([]);
    expect(statusesOf(f)).toEqual(['scheduled', 'confirmed']);
  });

  it('the statuses a caller asks for, e.g. a lesson already marked held', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    await repo(f.db).lessonsAhead('s1', NOW, ['scheduled', 'completed']);
    expect(statusesOf(f)).toEqual(['scheduled', 'completed']);
  });
});

describe('StudentLinkRepo.lessonsToEnter: the open ones, and those the student comes back to', () => {
  const NOW = new Date('2026-10-05T17:00:00Z');
  const row = (id: string, status: string, own: string | null) => ({
    id,
    status,
    starts_at: '2026-10-05T16:00:00Z',
    ends_at: '2026-10-05T17:30:00Z',
    room_opened_at: null,
    room_ended_at: null,
    teacher: null,
    rule: null,
    everybody: [
      { student_id: 's1', attendance: own, student: { guardian_id: 'g1' } },
      { student_id: 's2', attendance: 'on_time', student: { guardian_id: 'g2' } },
    ],
  });

  it('a held lesson only while the own report is to come and another family is on it', async () => {
    const back = row('back', 'completed', null);
    const ofOne = back.everybody.map((s) => ({ ...s, student: { guardian_id: 'g1' } }));
    const data = [
      row('open', 'confirmed', null),
      back,
      row('told', 'completed', 'late'),
      { ...back, id: 'siblings', everybody: ofOne },
    ];
    const f = fakeDb({ lessons: [{ data }] });
    const found = await repo(f.db).lessonsToEnter('s1', NOW);
    expect(found.map((l) => l.id)).toEqual(['open', 'back']);
    expect(Object.keys(found[0] ?? {})).not.toContain('everybody');
  });

  it('asks by the own row, which has a name apart from the row of everybody', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    await repo(f.db).lessonsToEnter('s1', NOW);
    expect(f.argsOf('lessons', 'eq')).toEqual(['own.student_id', 's1']);
    const select = String(f.argsOf('lessons', 'select')?.[0]);
    expect(select).toContain('own:lesson_students!inner(student_id)');
    expect(select).not.toMatch(/(^|, )lesson_students/);
  });
});
