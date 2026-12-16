import type { ChannelCard } from '@ab/shared';
import type { RoomTimes } from './lesson-room.types';

// The «بدأت الحلقة» and «انتهت الحلقة · N دقيقة» cards (docs/72 Part 7 item 4). Pure.

const MIN_MS = 60_000;

/** Whole minutes from the teacher's arrival to the end for everyone, never negative. */
export const lessonMinutes = (startedAt: string, endedAt: string): number =>
  Math.max(0, Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / MIN_MS));

export const startedCard = (l: RoomTimes): ChannelCard => ({
  type: 'lesson_started',
  lesson_id: l.id,
  ends_at: new Date(l.ends_at).toISOString(),
});

/** null when the room never started (no teacher came) or is not ended. */
export function endedCard(l: RoomTimes): Extract<ChannelCard, { type: 'lesson_ended' }> | null {
  if (l.started_at === null || l.room_ended_at === null) return null;
  return { type: 'lesson_ended', lesson_id: l.id, minutes: lessonMinutes(l.started_at, l.room_ended_at) };
}
