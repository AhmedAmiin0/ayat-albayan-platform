import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RULE_MARK } from '@/common/db/on-package';
import { PortalReportsRepo } from './portal-reports.repo';

describe('PortalReportsRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ lesson_reports: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new PortalReportsRepo(db).texts('r1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ lesson_reports: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new PortalReportsRepo(db).texts('r1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});

const recordingOf = (id: string, lesson: { children: string[]; countedOn: string | null }) => ({
  id,
  lesson_id: `lesson-${id}`,
  file_path: `lessons/${id}.mp4`,
  started_at: '2026-12-20T14:00:00Z',
  ended_at: null,
  size_bytes: null,
  lessons: {
    starts_at: '2026-12-20T14:00:00Z',
    teacher: null,
    lesson_students: lesson.children.map((student_id) => ({ student_id })),
    rule: lesson.countedOn === null ? null : { counted_on: lesson.countedOn },
  },
});

describe('PortalReportsRepo.visibleRecordings', () => {
  it('shows a private lesson only: no file of several children or of a group course', async () => {
    const data = [
      recordingOf('private', { children: ['s1'], countedOn: 'package' }),
      recordingOf('imported', { children: ['s1'], countedOn: null }),
      recordingOf('siblings', { children: ['s1', 's2'], countedOn: 'package' }),
      recordingOf('group', { children: ['s1'], countedOn: 'seat' }),
    ];
    const { db, calls } = fakeDb({ lesson_recordings: [{ data }] });
    const shown = await new PortalReportsRepo(db).visibleRecordings(data.map((r) => r.lesson_id));
    expect(shown.map((r) => r.id)).toEqual(['private', 'imported']);
    expect(calls.find((c) => c.method === 'select')?.args[0]).toContain(RULE_MARK);
  });
});
