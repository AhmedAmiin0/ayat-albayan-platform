// The seat routes' service over hand-made reads (test-only).
import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import { vi } from 'vitest';
import {
  AGORA,
  LESSON_ID,
  LESSON_ROOM,
  MEETING_ID,
  NOW,
  seat,
} from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraRoomService } from '@/modules/teaching/classroom/agora/room/agora-room.service';
import { SeatLife } from '@/modules/teaching/classroom/agora/room/seat-life';
import { SeatGate } from '@/modules/teaching/classroom/agora/room/seat-gate';
import { SeatLimit } from '@/modules/teaching/classroom/agora/room/seat-limit';
import { SeatRoom } from '@/modules/teaching/classroom/agora/room/seat-room';
import type { Seat } from '@/modules/teaching/classroom/agora/seats';
import { signPass } from '@/modules/teaching/classroom/agora/token';
import { LESSON } from '@/modules/teaching/classroom/classroom.fakes';

const MEETING = {
  id: MEETING_ID,
  title: 'اجتماع',
  created_by: null,
  created_at: '2026-10-05T15:00:00.000Z',
  ends_at: null,
  revoked: false,
  starts_at: null,
  planned_end_at: null,
  cancelled_at: null,
};
const PARTICIPANT = { user_id: null, join_link_id: '00000000-0000-4000-8000-0000000000f1' };

export const passOf = (uid = 1001, room = LESSON_ROOM, at = NOW): string =>
  signPass(AGORA, { room, uid }, at);

/** A guest's seat in an open lesson that is on Agora; each read can be changed. */
export function agoraRoom(held: Seat | null = seat(), config: typeof AGORA | null = AGORA) {
  const seats = {
    byUid: vi.fn().mockResolvedValue(held),
    peopleIn: vi.fn().mockResolvedValue(held ? [held] : []),
    showScreen: vi.fn().mockResolvedValue(undefined),
  };
  const lessons = {
    lesson: vi.fn().mockResolvedValue({ ...LESSON, id: LESSON_ID }),
    joinWindow: vi.fn().mockResolvedValue(DEFAULT_JOIN_WINDOW),
  };
  const usage = { hasLeft: vi.fn().mockResolvedValue(false) };
  const meetings = { byId: vi.fn().mockResolvedValue(MEETING) };
  const moderation = {
    participant: vi.fn().mockResolvedValue(PARTICIPANT),
    isBlocked: vi.fn().mockResolvedValue(false),
  };
  const servers = { serverOf: vi.fn().mockResolvedValue('agora') };
  const room = new SeatRoom(lessons, meetings, moderation, servers);
  const gate = new SeatGate(config, seats, room);
  const life = new SeatLife(lessons, meetings, usage);
  const service = new AgoraRoomService(gate, seats, new SeatLimit(), life);
  return { service, seats, lessons, usage, meetings, moderation, servers, MEETING };
}
