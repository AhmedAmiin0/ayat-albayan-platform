import { BadRequestException, ConflictException } from '@nestjs/common';
import type { PostgrestError } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { errorCode } from '@/common/http/errors';
import { callRpc, rpcError } from './rpc';

const pgError = (code: string, message: string): PostgrestError =>
  ({ code, message, details: '', hint: '', name: 'PostgrestError' }) as PostgrestError;

describe('rpcError — lesson RPC errors → HTTP (docs/10 §3)', () => {
  it('raised invalid_transition / rule_not_active / stale_time / course_changed / teacher_clash → 409', () => {
    const codes = ['invalid_transition', 'rule_not_active', 'stale_time', 'course_changed', 'teacher_clash'];
    for (const code of codes) {
      const e = rpcError(pgError('P0001', code));
      expect(e).toBeInstanceOf(ConflictException);
      expect(errorCode(e)).toBe(code);
      expect((e as ConflictException).getResponse()).toEqual({ code, message: code });
    }
  });

  it('the start change_course moves back (migration 20261219000700): 409 moved, 400 counted', () => {
    const changed = rpcError(pgError('P0001', 'start_date_changed'));
    expect([changed instanceof ConflictException, errorCode(changed)]).toEqual([true, 'start_date_changed']);
    const counted = rpcError(pgError('P0001', 'starts_before_subscription'));
    expect(counted).toBeInstanceOf(BadRequestException);
    expect(errorCode(counted)).toBe('starts_before_subscription');
  });

  it('a unique violation on a generated slot → 409 slot_taken; other unique keys are not', () => {
    const slot = 'duplicate key value violates unique constraint "lessons_rule_date_uidx"';
    expect(errorCode(rpcError(pgError('23505', slot)))).toBe('slot_taken');
    expect(errorCode(rpcError(pgError('23505', 'duplicate key "messages_dedup_key_key"')))).toBeUndefined();
  });

  it('any other P0001 or unknown error is not dressed up as a domain error', () => {
    expect(errorCode(rpcError(pgError('P0001', 'something else')))).toBeUndefined();
    expect(rpcError(pgError('XX000', 'boom'))).toBeInstanceOf(Error);
  });
});

describe('callRpc', () => {
  it('passes the function name and args, returns data, throws mapped errors', async () => {
    const calls: unknown[] = [];
    const db = {
      rpc: async (fn: string, args: unknown) => {
        calls.push([fn, args]);
        return fn === 'generate_rule_lessons' ? { data: [1], error: null } : { data: null, error: pgError('P0001', 'rule_not_active') };
      },
    } as unknown as Db;
    expect(await callRpc(db, 'generate_rule_lessons', { p: 1 })).toEqual([1]);
    expect(calls).toEqual([['generate_rule_lessons', { p: 1 }]]);
    await expect(callRpc(db, 'apply_lesson_changes', {})).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('a report that lands between the check and the write', () => {
  it('a stand-in or a cancel is a closed lesson: 409 invalid_transition, whichever it names', async () => {
    const error = { code: 'P0001', message: 'invalid_transition', hint: '', details: 'lesson-1' };
    const { db } = fakeDb({ 'rpc:apply_lesson_changes': [{ error }] });
    expect(await answerOfRejection(callRpc(db, 'apply_lesson_changes', {}))).toEqual({
      status: 409,
      body: { code: 'invalid_transition', message: 'invalid_transition' },
    });
  });
});

describe('a course another student shares (raise_course_tie)', () => {
  it('a refused write names the student to take off first', async () => {
    const at = '2027-02-01T14:00:00+00:00';
    const refused = { code: 'P0001', message: 'course_unattributed', hint: '' };
    const error = { ...refused, details: `s-guest|${at}` };
    const { db } = fakeDb({
      'rpc:apply_lesson_changes': [{ error }],
      students: [{ data: { name: 'ليان' } }],
    });
    expect(await answerOfRejection(callRpc(db, 'apply_lesson_changes', {}))).toMatchObject({
      status: 409,
      body: { code: 'course_unattributed', student: 'ليان', startsAt: new Date(at).toISOString() },
    });
  });
});

describe('errorCode', () => {
  it('is undefined for non-HTTP errors and bodies without a code', () => {
    expect(errorCode(new Error('x'))).toBeUndefined();
    expect(errorCode(new ConflictException({ message: 'duplicate' }))).toBeUndefined();
  });
});
