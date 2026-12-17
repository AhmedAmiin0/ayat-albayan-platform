import type { ChannelCard } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { answeredRequestIds, cardBubbleActions } from '../card-actions';

const REQ = 'b1000000-0000-4000-8000-000000000001';
const OTHER = 'b1000000-0000-4000-8000-000000000002';
const LESSON = 'c1000000-0000-4000-8000-000000000001';
const AT = '2026-12-16T18:00:00.000Z';
const request: ChannelCard = {
  ...{ type: 'reschedule_request', request_id: REQ, lesson_id: LESSON, proposed_starts_at: AT },
};
const answer: ChannelCard = {
  ...{ type: 'reschedule_answer', request_id: REQ, lesson_id: LESSON, accepted: true },
  starts_at: AT,
};
const invite: ChannelCard = { type: 'meeting_invite', meeting_id: LESSON, starts_at: null };
const started: ChannelCard = { type: 'lesson_started', lesson_id: LESSON, ends_at: AT };
const resource: ChannelCard = {
  ...{ type: 'lesson_resource', resource_id: OTHER, lesson_id: LESSON, kind: 'file' },
};
const NONE = new Set<string>();

describe('answeredRequestIds', () => {
  it('collects the requests a later answer card closed, and nothing else', () => {
    const rows = [{ card: request }, { card: null }, { card: answer }, { card: started }];
    expect([...answeredRequestIds(rows)]).toEqual([REQ]);
  });

  it('an empty thread answers nothing', () => {
    expect(answeredRequestIds([]).size).toBe(0);
  });
});

describe('cardBubbleActions', () => {
  it('a teacher answers an open request: both handlers get the card', () => {
    const onAccept = vi.fn();
    const onDecline = vi.fn();
    const got = cardBubbleActions(request, { actions: { onAccept, onDecline }, answered: NONE });
    got.onAccept?.();
    got.onDecline?.();
    expect(onAccept).toHaveBeenCalledWith(request);
    expect(onDecline).toHaveBeenCalledWith(request);
    expect(got.pending).toBe(false);
  });

  it('a decline passes on the note typed for the family', () => {
    const onDecline = vi.fn();
    const actions = { onAccept: vi.fn(), onDecline };
    cardBubbleActions(request, { actions, answered: NONE }).onDecline?.('ليس مناسبًا');
    cardBubbleActions(request, { actions, answered: NONE }).onDecline?.();
    expect(onDecline.mock.calls).toEqual([[request, 'ليس مناسبًا'], [request]]);
  });

  it('a request already answered in the thread offers no buttons', () => {
    const actions = { onAccept: vi.fn(), onDecline: vi.fn() };
    const got = cardBubbleActions(request, { actions, answered: new Set([REQ]) });
    expect(got).toEqual({});
  });

  it('without both answers (the family, a monitor) a request has no buttons', () => {
    expect(cardBubbleActions(request, { actions: { onAccept: vi.fn() }, answered: NONE })).toEqual(
      {},
    );
    expect(cardBubbleActions(request, { answered: NONE })).toEqual({});
  });

  it('the request whose answer is on its way waits; another one does not', () => {
    const actions = { onAccept: vi.fn(), onDecline: vi.fn(), pendingRequestId: REQ };
    expect(cardBubbleActions(request, { actions, answered: NONE }).pending).toBe(true);
    const later = { ...actions, pendingRequestId: OTHER };
    expect(cardBubbleActions(request, { actions: later, answered: NONE }).pending).toBe(false);
  });

  it('an invite opens only with onOpen, which gets the card', () => {
    const onOpen = vi.fn();
    cardBubbleActions(invite, { actions: { onOpen }, answered: NONE }).onOpen?.();
    expect(onOpen).toHaveBeenCalledWith(invite);
    expect(cardBubbleActions(invite, { actions: {}, answered: NONE })).toEqual({});
  });

  it('a resource opens only with onOpenResource, which gets the card', () => {
    const onOpenResource = vi.fn();
    cardBubbleActions(resource, { actions: { onOpenResource }, answered: NONE }).onOpen?.();
    expect(onOpenResource).toHaveBeenCalledWith(resource);
    const onOpen = vi.fn();
    expect(cardBubbleActions(resource, { actions: { onOpen }, answered: NONE })).toEqual({});
  });

  it('notices (start, end, answer) never carry actions', () => {
    const actions = { onAccept: vi.fn(), onDecline: vi.fn(), onOpen: vi.fn() };
    for (const card of [started, answer]) {
      expect(cardBubbleActions(card, { actions, answered: NONE })).toEqual({});
    }
  });
});
