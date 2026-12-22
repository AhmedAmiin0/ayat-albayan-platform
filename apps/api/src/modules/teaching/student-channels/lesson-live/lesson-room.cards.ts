import type { ChannelCard } from '@ab/shared';
import type { RoomTimes } from './lesson-room.types';

// The lesson started, ended and reopened cards (docs/72 Part 7 item 4). Pure.

const MIN_MS = 60_000;

/** Whole minutes from the teacher's arrival to the end for everyone, never negative. */
export const lessonMinutes = (startedAt: string, endedAt: string): number =>
  Math.max(0, Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / MIN_MS));

const iso = (at: string): string => new Date(at).toISOString();

export const startedCard = (l: RoomTimes): ChannelCard => ({
  type: 'lesson_started',
  lesson_id: l.id,
  starts_at: iso(l.starts_at),
  ends_at: iso(l.ends_at),
});

/** null when the room never started (no teacher came) or is not ended. */
export function endedCard(l: RoomTimes): Extract<ChannelCard, { type: 'lesson_ended' }> | null {
  if (l.started_at === null || l.room_ended_at === null) return null;
  const minutes = lessonMinutes(l.started_at, l.room_ended_at);
  const run = { lesson_id: l.id, starts_at: iso(l.starts_at) };
  return { type: 'lesson_ended', ...run, minutes, ended_at: iso(l.room_ended_at) };
}

/** reopenId: the lesson_room.reopened event's id, the same on every delivery of one reopen. */
export const reopenedCard = (l: RoomTimes, reopenId: string): ChannelCard => ({
  type: 'lesson_reopened',
  lesson_id: l.id,
  starts_at: iso(l.starts_at),
  reopen_id: reopenId,
});
