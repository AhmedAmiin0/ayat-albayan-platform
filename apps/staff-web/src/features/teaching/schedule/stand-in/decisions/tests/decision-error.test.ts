import { ApiError, t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { answerOf } from '@/features/teaching/schedule/stand-in/decisions';
import { YUSUF } from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';

const CLOCK = { cycle: '12', locale: 'ar', tz: 'Asia/Riyadh' } as const;
const S = t.hr.standIn;
const said = (body: unknown, status = 409) => answerOf(new ApiError(status, body), CLOCK);

describe('why a decision was refused', () => {
  it.each([
    ['gender_rule', S.errors.gender_rule],
    ['proposal_pending', S.errors.proposal_pending],
    ['leave_decided', S.errors.leave_decided],
    ['stale_time', S.web.staleTime],
  ])('409 %s, in words of this page', (code, reason) => {
    expect(said({ code })).toEqual({ state: 'failed', reason });
  });

  it.each([
    ['not_in_leave', S.errors.leave_decided],
    ['hr_part_off', S.web.off],
  ])('404 %s is not «try again»', (code, reason) => {
    expect(said({ code }, 404)).toEqual({ state: 'failed', reason });
  });

  it('a clash says which one and when', () => {
    const conflicts = [{ kind: 'teacher_busy', startsAt: YUSUF.lesson.starts_at }];
    expect(said({ code: 'conflict', conflicts }).reason).toContain('6:00 م');
  });

  it('a clash without its lines and an unknown code still say something', () => {
    expect(said({ code: 'conflict', conflicts: [] }).reason).not.toBe('');
    expect(said({ code: 'zzz' })).toEqual({ state: 'failed', reason: t.common.error });
  });
});

describe('no answer: the server may have saved it', () => {
  it.each([
    ['no network', new TypeError('Failed to fetch')],
    ['the time ran out', new DOMException('timed out', 'TimeoutError')],
    ['the server broke off', new ApiError(504)],
  ])('%s is «not known», never «not saved»', (_why, error) => {
    expect(answerOf(error, CLOCK)).toEqual({ state: 'unsure', reason: S.web.unsure });
  });
});
