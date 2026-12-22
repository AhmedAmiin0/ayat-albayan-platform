import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../core/http';
import { endedLooks } from './ended-looks';
import { endedInfoOf, endedOffer, msUntil, reopenedIn, stillReopenable, unlessReopenable } from './room-reopen';

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const OTHER = 'b2222222-2222-4222-8222-222222222222';
const ENDS = '2026-10-05T17:00:00.000Z';
const at = (iso: string) => Date.parse(iso);

describe('msUntil: the server instant a UI timer waits for', () => {
  it('counts down to the instant, then stays at 0', () => {
    expect(msUntil('2026-10-05T16:50:00.000Z', at('2026-10-05T16:49:00.000Z'))).toBe(60_000);
    expect(msUntil('2026-10-05T16:50:00.000Z', at('2026-10-05T16:50:00.000Z'))).toBe(0);
    expect(msUntil('2026-10-05T16:50:00.000Z', at('2026-10-05T16:55:00.000Z'))).toBe(0);
  });

  it('no instant (an older server) has nothing to wait for', () => {
    expect(msUntil(undefined, 0)).toBe(0);
    expect(msUntil(null, 0)).toBe(0);
  });
});

describe('endedOffer: what the ended screen offers', () => {
  const base = { running: true, reopened: false, mayReopen: false };

  it('the teacher or an admin reopens while the lesson time runs', () => {
    expect(endedOffer({ ...base, mayReopen: true })).toBe('reopen');
  });

  it('the family, or staff who may not reopen, try to enter again', () => {
    expect(endedOffer(base)).toBe('retry');
  });

  it('once reopened, everyone is offered the way back in at once', () => {
    expect(endedOffer({ ...base, reopened: true })).toBe('rejoin');
    expect(endedOffer({ ...base, mayReopen: true, reopened: true })).toBe('rejoin');
  });

  it('after the lesson time, nothing: today’s ended screen stays', () => {
    expect(endedOffer({ ...base, running: false, mayReopen: true })).toBe('none');
    expect(endedOffer({ ...base, running: false })).toBe('none');
    expect(endedOffer({ ...base, running: false, reopened: true })).toBe('none');
  });
});

describe('endedInfoOf: the reopen window of a 410 lesson_ended', () => {
  it('reads reopen_until and may_reopen from the refusal', () => {
    const body = { code: 'lesson_ended', reopen_until: ENDS, server_now: ENDS, may_reopen: true };
    expect(endedInfoOf(new ApiError(410, body))).toEqual({ reopenUntil: ENDS, mayReopen: true });
  });

  it('a joiner the server does not name as a reopener may not reopen', () => {
    const body = { code: 'lesson_ended', reopen_until: ENDS, may_reopen: false };
    expect(endedInfoOf(new ApiError(410, body))).toEqual({ reopenUntil: ENDS, mayReopen: false });
    const family = { code: 'lesson_ended', reopen_until: ENDS };
    expect(endedInfoOf(new ApiError(410, family)).mayReopen).toBe(false);
  });

  it('nothing for an older server, another refusal, or no error', () => {
    const none = { reopenUntil: null, mayReopen: false };
    expect(endedInfoOf(new ApiError(410, { code: 'lesson_ended' }))).toEqual(none);
    expect(endedInfoOf(new ApiError(410, { code: 'join_closed' }))).toEqual(none);
    expect(endedInfoOf(new Error('x'))).toEqual(none);
  });
});

describe('stillReopenable: a 410 lesson_ended that opens the room rather than a refusal', () => {
  it('while reopen_until is set', () => {
    expect(stillReopenable(new ApiError(410, { code: 'lesson_ended', reopen_until: ENDS }))).toBe(true);
  });

  it('not after the lesson time, from an older server, or for another refusal', () => {
    expect(stillReopenable(new ApiError(410, { code: 'lesson_ended', reopen_until: null }))).toBe(false);
    expect(stillReopenable(new ApiError(410, { code: 'lesson_ended' }))).toBe(false);
    expect(stillReopenable(new ApiError(410, { code: 'join_closed', reopen_until: ENDS }))).toBe(false);
  });
});

describe('unlessReopenable: a first join that opens the room on a reopenable end', () => {
  it('passes an answer through, answers null on a reopenable end, rethrows the rest', async () => {
    await expect(unlessReopenable(Promise.resolve('ok'))).resolves.toBe('ok');
    const ended = new ApiError(410, { code: 'lesson_ended', reopen_until: ENDS });
    await expect(unlessReopenable(Promise.reject(ended))).resolves.toBeNull();
    const closed = new ApiError(410, { code: 'join_closed' });
    await expect(unlessReopenable(Promise.reject(closed))).rejects.toBe(closed);
  });
});

describe('reopenedIn: a reopened card of this lesson (over Realtime)', () => {
  const card = { type: 'lesson_reopened', lesson_id: LESSON, reopen_id: OTHER } as const;

  it('is this lesson’s reopen', () => {
    expect(reopenedIn(card, LESSON)).toBe(true);
  });

  it('not another lesson’s, nor another card', () => {
    expect(reopenedIn(card, OTHER)).toBe(false);
    expect(reopenedIn({ type: 'lesson_ended', lesson_id: LESSON, minutes: 3 }, LESSON)).toBe(false);
    expect(reopenedIn(null, LESSON)).toBe(false);
  });
});

describe('endedLooks: one line and button per offer, in the viewer’s words', () => {
  const words = {
    ...{ teacherBody: 'T', reopen: 'R', familyBody: 'F', retry: 'A' },
    ...{ reopened: 'O', rejoin: 'J', endedBody: 'E' },
  };

  it('gives every offer its line, and a button to all but none', () => {
    expect(endedLooks(words)).toEqual({
      reopen: { detail: 'T', label: 'R' },
      retry: { detail: 'F', label: 'A' },
      rejoin: { detail: 'O', label: 'J' },
      none: { detail: 'E', label: null },
    });
  });
});
