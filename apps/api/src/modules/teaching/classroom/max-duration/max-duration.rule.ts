import { z } from 'zod';
import { targetOfRoom } from '@/modules/teaching/classroom/recordings/recording-target';
import type { RoomTarget } from '@ab/schedule';

const MINUTE_MS = 60_000;

/** The audit reason of a meeting this job ended. */
export const AUTO_END_REASON = 'auto_max_duration';

/**
 * settings.meeting_max_minutes as the cutoff instant: anything open since before it is closed.
 * null = the job is off (0, empty, not a whole positive number).
 */
export function cutoffOf(minutes: number | null | undefined, now: Date): Date | null {
  if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes <= 0) return null;
  return new Date(now.getTime() - minutes * MINUTE_MS);
}

/** Open longer than the limit: strictly before the cutoff (exactly at the limit stays open). */
export function openTooLong(openedAt: string | Date | null | undefined, cutoff: Date): boolean {
  if (openedAt === null || openedAt === undefined) return false;
  const at = typeof openedAt === 'string' ? Date.parse(openedAt) : openedAt.getTime();
  return Number.isFinite(at) && at < cutoff.getTime();
}

export interface MeetingTimes {
  created_at: string;
  starts_at: string | null;
  ends_at: string | null;
  cancelled_at: string | null;
}

/** A meeting's room is open from its start (scheduled) or its creation (instant). */
const meetingOpenedAt = (m: MeetingTimes): string => m.starts_at ?? m.created_at;

/** Not ended nor cancelled, and open longer than the limit. */
export function meetingOverdue(m: MeetingTimes, cutoff: Date): boolean {
  return !m.ends_at && !m.cancelled_at && openTooLong(meetingOpenedAt(m), cutoff);
}

/** One LiveKit room as ListRooms answers it. createdAt null: LiveKit did not say. */
export interface LiveRoom {
  name: string;
  createdAt: Date | null;
}

/** A room the platform owns (`lesson-<uuid>` / `meeting-<uuid>`) with its target. */
export interface OwnedRoom extends LiveRoom {
  target: RoomTarget;
}

const asNumber = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null;
};

/** creation_time_ms, else creation_time (seconds; protojson sends int64 as a string). */
function createdAtOf(room: Record<string, unknown>): Date | null {
  const ms = asNumber(room.creation_time_ms);
  if (ms !== null) return new Date(ms);
  const s = asNumber(room.creation_time);
  return s === null ? null : new Date(s * 1000);
}

const listRoomsSchema = z.object({ rooms: z.array(z.unknown()) });
/** Loose: createdAtOf reads the creation time keys as LiveKit sent them. */
const liveRoomSchema = z.object({ name: z.string() }).loose();

/** The rooms of a ListRooms answer (anything malformed is left out). */
export function liveRooms(answer: Record<string, unknown>): LiveRoom[] {
  const rooms = listRoomsSchema.safeParse(answer).data?.rooms ?? [];
  return rooms.flatMap((r) => {
    const room = liveRoomSchema.safeParse(r).data;
    return room ? [{ name: room.name, createdAt: createdAtOf(room) }] : [];
  });
}

/** Only the rooms the API named; a room it cannot attribute is never touched. */
export function ownedRooms(rooms: readonly LiveRoom[], skip: ReadonlySet<string>): OwnedRoom[] {
  const out: OwnedRoom[] = [];
  for (const room of rooms) {
    const target = targetOfRoom(room.name);
    if (target && !skip.has(room.name)) out.push({ ...room, target });
  }
  return out;
}
