import { describe, expect, it } from 'vitest';
import { channelCardOf } from '../channel-card.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-18T08:00:00.000Z';

describe('channelCardOf', () => {
  it.each([
    { type: 'reschedule_request', request_id: ID, lesson_id: ID, proposed_starts_at: AT },
    { type: 'reschedule_answer', request_id: ID, lesson_id: ID, accepted: false, starts_at: AT },
    { type: 'lesson_started', lesson_id: ID, ends_at: AT },
    { type: 'lesson_ended', lesson_id: ID, minutes: 45 },
    { type: 'lesson_started', lesson_id: ID, starts_at: AT, ends_at: AT },
    { type: 'lesson_ended', lesson_id: ID, starts_at: AT, minutes: 45 },
    { type: 'lesson_ended', lesson_id: ID, starts_at: AT, minutes: 9, ended_at: AT },
    { type: 'lesson_reopened', lesson_id: ID, starts_at: AT, reopen_id: ID },
    { type: 'lesson_resource', resource_id: ID, lesson_id: ID, kind: 'voice' },
    { type: 'meeting_invite', meeting_id: ID, starts_at: null },
  ])('reads a $type card', (raw) => {
    expect(channelCardOf(raw)).toEqual(raw);
  });

  it('keeps a card with a field this build does not know, without that field', () => {
    const later = { type: 'lesson_ended', lesson_id: ID, minutes: 45, teacher_name: 'x', next: 1 };
    expect(channelCardOf(later)).toEqual({ type: 'lesson_ended', lesson_id: ID, minutes: 45 });
  });

  it.each([
    ['nothing', null],
    ['an unknown type', { type: 'poll', lesson_id: ID }],
    ['negative minutes', { type: 'lesson_ended', lesson_id: ID, minutes: -1 }],
    ['a reopen without its key', { type: 'lesson_reopened', lesson_id: ID, starts_at: AT }],
  ])('reads %s as no card', (_label, raw) => {
    expect(channelCardOf(raw)).toBeNull();
  });
});
