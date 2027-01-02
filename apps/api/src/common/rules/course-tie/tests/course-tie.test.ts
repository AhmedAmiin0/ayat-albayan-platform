import { PostgrestError } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import {
  courseTie,
  namedTie,
  pauseTie,
  sharedRefusal,
  throwShared,
} from '@/common/rules/course-tie';

const TIE = { student_id: 's-guest', starts_at: '2027-02-01T14:00:00+00:00' };
const DETAIL = `${TIE.student_id}|${TIE.starts_at}`;
const NAMED = { student: 'ليان', startsAt: '2027-02-01T14:00:00.000Z' };
const withName = (more: Parameters<typeof fakeDb>[0] = {}) =>
  fakeDb({ students: [{ data: { name: 'ليان' } }], ...more });
const raised = (details: string, message = 'course_unattributed') =>
  new PostgrestError({ code: 'P0001', message, hint: '', details });

describe('who shares a course (R-SCH-14)', () => {
  it('names the student the database found, and the lesson to open', async () => {
    const t = withName({ 'rpc:course_tie': [{ data: TIE }] });
    expect(await courseTie(t.db, { subscriptionId: 'sub', flow: 'cancel' })).toEqual(NAMED);
    expect(t.argsOf('rpc:course_tie', 'rpc')).toEqual([
      { p_subscription: 'sub', p_flow: 'cancel' },
    ]);
  });

  it('nobody shares it: null, and no name is read', async () => {
    const t = fakeDb({ 'rpc:student_pause_tie': [{ data: null }] });
    expect(await pauseTie(t.db, 'student')).toBeNull();
    expect(t.trips).toEqual(['rpc:student_pause_tie']);
  });

  it('a paused course has no lesson to open', async () => {
    const tie = { ...TIE, starts_at: null };
    expect(await namedTie(withName().db, tie)).toEqual({ student: 'ليان', startsAt: null });
  });
});

describe('the refusal', () => {
  it('a refused write names the student the database raised', async () => {
    const refused = sharedRefusal(withName().db, raised(DETAIL));
    expect(
      await answerOfRejection(refused.then((e) => Promise.reject(e ?? new Error('none')))),
    ).toMatchObject({ status: 409, body: { code: 'course_unattributed', ...NAMED } });
  });

  it.each(['', 'not json', 's-guest|soon', '|2027-02-01T14:00:00+00:00'])(
    'without a readable detail (%s) it is not ours',
    async (d) => {
      expect(await sharedRefusal(fakeDb({}).db, raised(d))).toBeNull();
    },
  );

  it('another error is not ours', async () => {
    expect(await sharedRefusal(fakeDb({}).db, raised(DETAIL, 'course_changed'))).toBeNull();
  });

  it('throws only while somebody shares', () => {
    expect(() => throwShared(null)).not.toThrow();
    expect(() => throwShared(NAMED)).toThrow('course_unattributed');
  });
});
