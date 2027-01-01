import { CHANNEL_CARD_TYPES, type ChannelCard } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { cardQueryKeys, DEFAULT_CARD_KEYS, realtimeCardOf } from '../card-keys';
import type { CardKeyBuilders } from '../lesson-live.types';

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const OTHER = 'b2222222-2222-4222-8222-222222222222';
const AT = '2026-12-18T10:00:00.000Z';
const KEYS: CardKeyBuilders = {
  runningLessons: () => [['running']],
  lessonWindows: () => [['window']],
  lessons: (id) => [['lessons', id]],
  rescheduleRequests: (id) => [['reschedule', id]],
  lessonResources: (id) => [['resources', id]],
  meetings: () => [['meetings']],
};
const CARDS: Record<ChannelCard['type'], ChannelCard> = {
  lesson_started: { type: 'lesson_started', lesson_id: LESSON, ends_at: AT },
  lesson_ended: { type: 'lesson_ended', lesson_id: LESSON, minutes: 30 },
  lesson_reopened: { type: 'lesson_reopened', lesson_id: LESSON, reopen_id: OTHER },
  reschedule_request: { type: 'reschedule_request', request_id: OTHER, lesson_id: LESSON, proposed_starts_at: AT },
  reschedule_answer: { type: 'reschedule_answer', request_id: OTHER, lesson_id: LESSON, accepted: true, starts_at: AT },
  lesson_resource: { type: 'lesson_resource', resource_id: OTHER, lesson_id: LESSON, kind: 'file' },
  meeting_invite: { type: 'meeting_invite', meeting_id: OTHER, starts_at: null },
};

describe('cardQueryKeys: one map from card type to the reads it refreshes', () => {
  it('start, end and reopen refresh the running lesson, the call window and the lesson', () => {
    const want = [['running'], ['window'], ['lessons', LESSON]];
    expect(cardQueryKeys(CARDS.lesson_started, KEYS)).toEqual(want);
    expect(cardQueryKeys(CARDS.lesson_ended, KEYS)).toEqual(want);
    expect(cardQueryKeys(CARDS.lesson_reopened, KEYS)).toEqual(want);
  });

  it('a reschedule card refreshes the lesson, its requests and the call window', () => {
    const want = [['lessons', LESSON], ['reschedule', LESSON], ['window']];
    expect(cardQueryKeys(CARDS.reschedule_request, KEYS)).toEqual(want);
    expect(cardQueryKeys(CARDS.reschedule_answer, KEYS)).toEqual(want);
  });

  it('a resource refreshes the lesson’s resources; an invite the meetings', () => {
    expect(cardQueryKeys(CARDS.lesson_resource, KEYS)).toEqual([['resources', LESSON]]);
    expect(cardQueryKeys(CARDS.meeting_invite, KEYS)).toEqual([['meetings']]);
  });

  it('has an entry for every card type, and none for no card', () => {
    for (const type of CHANNEL_CARD_TYPES)
      expect(cardQueryKeys(CARDS[type], KEYS).length).toBeGreaterThan(0);
    expect(cardQueryKeys(null, KEYS)).toEqual([]);
  });

  it('the default builders reach the lesson-live routes’ own keys', () => {
    const keys = cardQueryKeys(CARDS.lesson_started, DEFAULT_CARD_KEYS).map((k) => k.join('/'));
    expect(keys).toContain('teachers/me/running-lessons');
    expect(keys).toContain('teachers/me/channels/:id/running-lesson');
    expect(keys).toContain('portal/students/:id/channel/lesson-window');
  });

  it('an invite reaches the family’s running meeting', () => {
    const keys = cardQueryKeys(CARDS.meeting_invite, DEFAULT_CARD_KEYS).map((k) => k.join('/'));
    expect(keys).toEqual(['meetings', 'portal/students/:id/meetings/running']);
  });
});

describe('realtimeCardOf: a saved card', () => {
  const saved = (card: unknown) => realtimeCardOf({ eventType: 'UPDATE', new: { kind: 'card', card } });

  it('a meeting’s invite saved again is read: the meeting changed', () => {
    expect(saved(CARDS.meeting_invite)).toEqual(CARDS.meeting_invite);
  });

  it('every other card saved again stays unread', () => {
    for (const type of CHANNEL_CARD_TYPES.filter((t) => t !== 'meeting_invite'))
      expect(saved(CARDS[type])).toBeNull();
    expect(saved({ type: 'meeting_invite' })).toBeNull();
    expect(realtimeCardOf({ eventType: 'DELETE', new: {} })).toBeNull();
  });
});

describe('realtimeCardOf', () => {
  it('reads the card of a new card row from the Realtime payload', () => {
    const payload = { eventType: 'INSERT', new: { kind: 'card', card: CARDS.lesson_ended } };
    expect(realtimeCardOf(payload)).toEqual(CARDS.lesson_ended);
  });

  it('null for a plain message, an edit, a bad card or no payload at all', () => {
    expect(realtimeCardOf({ eventType: 'INSERT', new: { kind: 'text', card: null } })).toBeNull();
    expect(realtimeCardOf({ eventType: 'INSERT', new: { kind: 'card', card: { type: 'x' } } })).toBeNull();
    expect(realtimeCardOf(undefined)).toBeNull();
  });
});
