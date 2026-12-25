// Test fixtures of the max-duration job (not shipped; excluded from the build by *.fakes.ts).
import { vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import type { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import type { FetchLike } from '@/common/infra/http/failure';
import { roomControls } from '@/modules/teaching/classroom/engines/room-control.fakes';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { sentBody, twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import type { RecordingRepo } from '@/modules/teaching/classroom/recordings/recording.repo';
import type { Inside, RoomLesson } from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';
import type { MaxDurationRepo, OverdueMeeting } from '@/modules/teaching/classroom/live/max-duration/max-duration.repo';
import type { MaxDurationSettings } from '@/modules/teaching/classroom/live/max-duration/max-duration.settings';
import { MeetingAutoEnd } from '@/modules/teaching/classroom/live/max-duration/meeting-auto-end';
import { MeetingMaxDurationJob } from '@/modules/teaching/classroom/live/max-duration/meeting-max-duration.job';
import { RoomCloser } from '@/modules/teaching/classroom/live/max-duration/room-closer';

export const NOW = new Date('2026-10-30T12:00:00.000Z');
export const M1 = '00000000-0000-4000-8000-0000000000a1';
export const L1 = '00000000-0000-4000-8000-0000000000b1';
export const L2 = '00000000-0000-4000-8000-0000000000b2';
const secondsAgo = (min: number): string => String(Math.floor(NOW.getTime() / 1000) - min * 60);

interface FakeRoom {
  name: string;
  minutesAgo: number;
}

/** LiveKit behind the real LivekitApi: ListRooms, DeleteRoom (404 once gone), StopEgress. */
function fakeLivekit(rooms: FakeRoom[]) {
  const live = new Map(rooms.map((r) => [r.name, r]));
  const deleted: string[] = [];
  const stopped: string[] = [];
  const failOn = new Set<string>();
  const answer = (status: number, body: object) => Promise.resolve(twirpAnswer(status, body));
  const http = vi.fn<FetchLike>((url, init) => {
    const body = sentBody(init) as { room?: string; egress_id?: string };
    if (url.endsWith('/ListRooms')) {
      const list = [...live.values()].map((r) => ({
        name: r.name,
        creation_time: secondsAgo(r.minutesAgo),
      }));
      return answer(200, { rooms: list });
    }
    if (url.endsWith('/StopEgress')) {
      stopped.push(body.egress_id ?? '');
      return answer(200, {});
    }
    const room = body.room ?? '';
    if (failOn.has(room)) return answer(500, { code: 'internal' });
    if (!live.delete(room)) return answer(404, { code: 'not_found' });
    deleted.push(room);
    return answer(200, {});
  });
  return { api: new LivekitApi(() => CONFIG, http), http, deleted, stopped, failOn };
}

/** MaxDurationRepo over `meetings` (one in `ended` is no longer selected) and `lessons`. */
function fakeRepo(meetings: OverdueMeeting[], ended: Map<string, string>, lessons: RoomLesson[]) {
  return {
    overdueMeetings: vi.fn(async () => meetings.filter((m) => !ended.has(m.id))),
    roomLessons: vi.fn<MaxDurationRepo['roomLessons']>(async () => lessons),
  };
}

/** InternalMeetingsQueries.end as the database answers it: stamped once, then kept. */
function fakeMeetingStore() {
  const ended = new Map<string, string>();
  return {
    ended,
    end: vi.fn(async (id: string, at: string) => {
      if (!ended.has(id)) ended.set(id, at);
      return { id, ends_at: ended.get(id) ?? null };
    }),
  };
}

export const overdue = (id: string, over: Partial<OverdueMeeting> = {}): OverdueMeeting => ({
  id, created_at: '2026-10-30T09:00:00.000Z', starts_at: null, ends_at: null, cancelled_at: null, ...over,
});

export const S1 = '00000000-0000-4000-8000-0000000000c1';
/** Inside a room by a role with no join link (staff, a guardian's login). */
export const seat = (role: string): Inside => ({ role, link: null });
export const TEACHER = seat('teacher');
/** The student, by their lesson link. */
export const STUDENT: Inside = { role: 'guest', link: { student_id: S1 } };

/**
 * A lesson that ended ten minutes before NOW, its teacher and its student still inside. Nobody
 * reached it before unless `entered` says so: a rejoin needs its joiner there.
 */
export const roomLesson = (id: string, over: Partial<RoomLesson> = {}): RoomLesson => ({
  id, ends_at: '2026-10-30T11:50:00.000Z', status: 'scheduled', room_ended_at: null,
  inside: [TEACHER, STUDENT], entered: [], ...over,
});

interface JobParts {
  minutes?: number;
  meetings?: OverdueMeeting[];
  rooms?: FakeRoom[];
  egress?: Record<string, string>;
  /** What roomLessons answers (default: no lesson, so nobody inside). */
  lessons?: RoomLesson[];
  /** settings.join_closes_after_min. */
  closesAfterMin?: number;
}

const settingsOf = (parts: JobParts) => {
  const values = {
    meeting_max_minutes: parts.minutes ?? 120,
    join_opens_before_min: 15,
    join_closes_after_min: parts.closesAfterMin ?? 120,
  };
  return { read: vi.fn(async () => values) };
};

export function jobWith(parts: JobParts = {}) {
  const lk = fakeLivekit(parts.rooms ?? []);
  const store = fakeMeetingStore();
  const repo = fakeRepo(parts.meetings ?? [], store.ended, parts.lessons ?? []);
  const audit = { record: vi.fn(async () => undefined) };
  const egress = parts.egress ?? {};
  const recordings = { runningEgress: vi.fn(async (t: { id: string }) => egress[t.id] ?? null) };
  const settings = settingsOf(parts);
  const ender = new MeetingAutoEnd(
    store as unknown as InternalMeetingsRepo,
    audit as unknown as AuditService,
  );
  const recorded = recordings as unknown as RecordingRepo;
  const closer = new RoomCloser(roomControls(lk.api), recorded, lk.api);
  const job = new MeetingMaxDurationJob(
    repo as unknown as MaxDurationRepo,
    closer,
    ender,
    settings as unknown as MaxDurationSettings,
  );
  return { job, lk, repo, store, audit, recordings };
}
