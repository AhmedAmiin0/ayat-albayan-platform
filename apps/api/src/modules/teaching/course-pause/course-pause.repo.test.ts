import type { PostgrestError } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import { CoursePauseRepo, pauseRpcError } from './course-pause.repo';

const pg = (code: string, message: string): PostgrestError => ({ code, message, details: '', hint: '', name: 'PostgrestError' }) as PostgrestError;
const statusOf = (e: Error) => (e as unknown as { getStatus(): number }).getStatus();

describe('pauseRpcError (migration 956 codes → HTTP)', () => {
  it.each([
    ['date_in_past', 400], ['invalid_range', 400], ['already_paused', 409], ['pause_not_open', 409], ['student_not_found', 404], ['pause_not_found', 404],
  ])('%s → %i', (code, status) => {
    expect(statusOf(pauseRpcError(pg('P0001', code)))).toBe(status);
  });

  it('a lost race on the one-open index reads as already_paused', () => {
    const e = pauseRpcError(pg('23505', 'duplicate key value violates unique constraint "course_pauses_one_open"'));
    expect([statusOf(e), (e as unknown as { getResponse(): { code: string } }).getResponse().code]).toEqual([409, 'already_paused']);
  });

  it('anything else stays a plain DB error', () => {
    expect(pauseRpcError(pg('42P01', 'missing')).message).toMatch(/db error 42P01/);
  });
});

describe('previewStarts (what a pause would take the student out of)', () => {
  it('open lessons in the window, earliest first; lessons of a group course stay out', async () => {
    const at = (starts_at: string) => ({ lesson: { starts_at } });
    const found = [at('2026-10-03T10:00:00Z'), at('2026-10-02T10:00:00Z')];
    const f = fakeDb({ lesson_students: [{ data: found }] });
    const w = { studentId: 'st', start: new Date(0), end: new Date(1) };
    expect(await new CoursePauseRepo(f.db).previewStarts(w)).toEqual([
      '2026-10-02T10:00:00Z',
      '2026-10-03T10:00:00Z',
    ]);
    expect(f.argsOf('lesson_students', 'lt')).toEqual(['lesson.starts_at', w.end.toISOString()]);
    expect(seatsLeftOut(f, 'lesson_students', 'lesson.')).toBe(true);
  });
});

/** A subscriptions update recorder: every filter call, answering the ids `rows`. */
function updateDb(rows: { id: string }[]) {
  const calls: unknown[][] = [];
  const chain: Record<string, unknown> = {};
  for (const m of ['update', 'eq']) chain[m] = (...a: unknown[]) => (calls.push([m, ...a]), chain);
  chain['select'] = (...a: unknown[]) => (calls.push(['select', ...a]), Promise.resolve({ data: rows, error: null }));
  return { calls, db: { from: (t: string) => (calls.push(['from', t]), chain) } as unknown as Db };
}

describe('liftLegacyPause (old package-only pauses)', () => {
  it('lifts EVERY paused package of the student (not only the newest) and answers their ids', async () => {
    const f = updateDb([{ id: 's-new' }, { id: 's-old' }]);
    expect(await new CoursePauseRepo(f.db).liftLegacyPause({ studentId: 'st' })).toEqual(['s-new', 's-old']);
    expect(f.calls).toEqual([['from', 'subscriptions'], ['update', { status: 'unpaid' }], ['eq', 'student_id', 'st'], ['eq', 'status', 'paused'], ['select', 'id']]);
  });

  it('a package row\'s «استئناف» lifts only that row (of this student, still paused)', async () => {
    const f = updateDb([]);
    expect(await new CoursePauseRepo(f.db).liftLegacyPause({ studentId: 'st', subscriptionId: 'sub' })).toEqual([]);
    expect(f.calls).toContainEqual(['eq', 'id', 'sub']);
    expect(f.calls).toContainEqual(['eq', 'student_id', 'st']);
  });
});

describe('a course another student shares is not paused (R-SCH-14)', () => {
  const named = { student: 'ليان', startsAt: '2027-02-01T14:00:00.000Z' };
  const students = () => [{ data: { name: 'ليان' } }];

  it('tie: who shares it, with the name; null while nobody does', async () => {
    const tie = { student_id: 's2', starts_at: '2027-02-01T14:00:00+00:00' };
    const t = fakeDb({
      'rpc:student_pause_tie': [{ data: tie }, { data: null }],
      students: students(),
    });
    expect(await new CoursePauseRepo(t.db).tie('s1')).toEqual(named);
    expect(await new CoursePauseRepo(t.db).tie('s1')).toBeNull();
    expect(t.argsOf('rpc:student_pause_tie', 'rpc')).toEqual([{ p_student: 's1' }]);
  });

  it('call: the refusal inside the write names the student when the database does', async () => {
    const raised = { code: 'P0001', message: 'course_unattributed' };
    const details = 's2|2027-02-01T14:00:00+00:00';
    const fn = 'rpc:course_pause_start';
    const refuse = (error: object) =>
      answerOfRejection(
        new CoursePauseRepo(
          fakeDb({ [fn]: [{ error: { ...raised, ...error } }], students: students() }).db,
        ).call('course_pause_start', {}),
      );
    const code = 'course_unattributed';
    expect(await refuse({ details })).toMatchObject({ status: 409, body: { code, ...named } });
    expect(await refuse({})).toEqual({ status: 409, body: { code, message: code } });
  });
});
