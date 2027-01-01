import { teacherLessonRoutes } from '@ab/schedule';
import {
  channelCardOf,
  portalMeetingRoutes,
  type ChannelCard,
  type ChannelCardType } from '@ab/shared';
import { z } from 'zod';
import { pathKey } from '../../../core/keys';
import { lessonLiveKeys } from './lesson-live.keys';
import type { CardKeyBuilders } from './lesson-live.types';

type Key = readonly unknown[];
type Of<T extends ChannelCardType> = Extract<ChannelCard, { type: T }>;
type Strategy = { [T in ChannelCardType]: (card: Of<T>, keys: CardKeyBuilders) => Key[] };

type RoomCard = Of<'lesson_started' | 'lesson_ended' | 'lesson_reopened'>;
const lessonRoom = (card: RoomCard, keys: CardKeyBuilders) => [
  ...keys.runningLessons(),
  ...keys.lessonWindows(),
  ...keys.lessons(card.lesson_id),
];
const reschedule = (card: Of<'reschedule_request' | 'reschedule_answer'>, keys: CardKeyBuilders) => [
  ...keys.lessons(card.lesson_id),
  ...keys.rescheduleRequests(card.lesson_id),
  ...keys.lessonWindows(),
];

/**
 * THE map from a chat card to the reads it makes stale (docs/72 Part 7, rule 20): a card row is
 * the clients' only notice of a lesson flow event, so its arrival over Realtime refreshes these.
 */
const CARD_KEYS: Strategy = {
  lesson_started: lessonRoom,
  lesson_ended: lessonRoom,
  lesson_reopened: lessonRoom,
  reschedule_request: reschedule,
  reschedule_answer: reschedule,
  lesson_resource: (card, keys) => keys.lessonResources(card.lesson_id),
  meeting_invite: (_card, keys) => keys.meetings(),
};

const run = <T extends ChannelCardType>(type: T, card: Of<T>, keys: CardKeyBuilders): Key[] =>
  CARD_KEYS[type](card, keys);

export const cardQueryKeys = (card: ChannelCard | null, keys: CardKeyBuilders): Key[] =>
  card ? run(card.type, card, keys) : [];

/**
 * The shared reads. Lesson lists: the staff week, the teacher's own, the whole family portal.
 * rescheduleRequests and lessonResources name the roots their key factories use
 * (['reschedule-requests'], ['lesson-resources']).
 */
export const DEFAULT_CARD_KEYS: CardKeyBuilders = {
  runningLessons: lessonLiveKeys.runnings,
  lessonWindows: lessonLiveKeys.windows,
  lessons: () => [['lessons'], teacherLessonRoutes.lessons.key.all, pathKey('/portal')],
  rescheduleRequests: (lessonId) => [['reschedule-requests', lessonId]],
  lessonResources: (lessonId) => [['lesson-resources', lessonId]],
  meetings: () => [['meetings'], portalMeetingRoutes.running.key.all],
};

const cardRow = z.discriminatedUnion('eventType', [
  z.object({
    eventType: z.literal('INSERT'),
    new: z.object({ kind: z.literal('card'), card: z.unknown() }),
  }),
  z.object({
    eventType: z.literal('UPDATE'),
    new: z.object({ kind: z.literal('card'), card: z.looseObject({ type: z.literal('meeting_invite') }) }),
  }),
]);

/**
 * The card of a new card row in a Realtime postgres_changes payload, or of a meeting's invite saved
 * again (the meeting ended, was cancelled or moved); null for anything else.
 */
export function realtimeCardOf(payload: unknown): ChannelCard | null {
  const row = cardRow.safeParse(payload);
  return row.success ? channelCardOf(row.data.new.card) : null;
}
