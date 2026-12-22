import type { ChannelCard } from '@ab/shared';

const ID = 'b1000000-0000-4000-8000-000000000001';
const AT = '2026-12-16T18:00:00.000Z';

/** One card of every kind, for the web and phone showcases. */
export const CHANNEL_CARD_SAMPLES: {
  answers: readonly ChannelCard[];
  request: ChannelCard;
  invite: ChannelCard;
} = {
  answers: [
    { type: 'reschedule_answer', request_id: ID, lesson_id: ID, accepted: true, starts_at: AT },
    { type: 'reschedule_answer', request_id: ID, lesson_id: ID, accepted: false, starts_at: AT },
    { type: 'lesson_started', lesson_id: ID, ends_at: AT },
    { type: 'lesson_ended', lesson_id: ID, minutes: 45 },
    { type: 'lesson_reopened', lesson_id: ID, reopen_id: ID },
    { type: 'lesson_resource', resource_id: ID, lesson_id: ID, kind: 'voice' },
  ],
  request: { type: 'reschedule_request', request_id: ID, lesson_id: ID, proposed_starts_at: AT },
  invite: { type: 'meeting_invite', meeting_id: ID, starts_at: null },
};
