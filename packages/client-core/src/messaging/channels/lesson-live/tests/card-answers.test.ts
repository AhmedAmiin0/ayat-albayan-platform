import type { ChannelCard } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../../core/http';
import { cardAnswerActions, requestAnswerOptions } from '../card-answers';
import { lessonLiveKeys } from '../lesson-live.keys';

const REQ = 'c1111111-1111-4111-8111-111111111111';
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const card: Extract<ChannelCard, { type: 'reschedule_request' }> = {
  ...{ type: 'reschedule_request', request_id: REQ, lesson_id: LESSON },
  proposed_starts_at: '2026-12-20T15:00:00.000Z',
};
const idle = () => ({ mutate: vi.fn(), isPending: false, variables: undefined, error: null });

describe('cardAnswerActions', () => {
  it('accept and decline send the card request id', () => {
    const accept = idle();
    const decline = idle();
    const { cards } = cardAnswerActions({ accept, decline });
    cards.onAccept?.(card);
    cards.onDecline?.(card);
    expect(accept.mutate).toHaveBeenCalledWith({ requestId: REQ });
    expect(decline.mutate).toHaveBeenCalledWith({ requestId: REQ });
  });

  it('a decline carries the note typed for the family; an empty one is left out', () => {
    const decline = idle();
    const { cards } = cardAnswerActions({ accept: idle(), decline });
    cards.onDecline?.(card, 'الموعد غير مناسب');
    cards.onDecline?.(card, '');
    expect(decline.mutate.mock.calls).toEqual([
      [{ requestId: REQ, note: 'الموعد غير مناسب' }],
      [{ requestId: REQ }],
    ]);
  });

  it('the request whose answer is on its way waits; nothing waits when idle', () => {
    const busy = { ...idle(), isPending: true, variables: { requestId: REQ } };
    expect(cardAnswerActions({ accept: idle(), decline: busy }).cards.pendingRequestId).toBe(REQ);
    expect(
      cardAnswerActions({ accept: idle(), decline: idle() }).cards.pendingRequestId,
    ).toBeNull();
  });

  it('a refused answer is a problem in words; none without one', () => {
    const failed = { ...idle(), error: new ApiError(409, { code: 'conflict', conflicts: [] }) };
    expect(cardAnswerActions({ accept: failed, decline: idle() }).problem).toBe('conflict');
    expect(cardAnswerActions({ accept: idle(), decline: idle() }).problem).toBeNull();
  });
});

describe('requestAnswerOptions', () => {
  it('posts to her own routes, then refreshes her lessons and the lesson windows', async () => {
    const call = vi.fn().mockResolvedValue({ id: LESSON });
    const invalidate = vi.fn().mockResolvedValue(undefined);
    const options = requestAnswerOptions({ call, invalidate });
    await options.accept.mutationFn({ requestId: REQ });
    await options.decline.mutationFn({ requestId: REQ, note: '' });
    const sent = JSON.stringify(call.mock.calls);
    expect(sent).toContain('/teachers/me/requests/:id/accept');
    expect(sent).toContain('/teachers/me/requests/:id/decline');
    await options.accept.onSuccess();
    expect(invalidate).toHaveBeenCalledWith(lessonLiveKeys.windows()[0]);
  });
});
