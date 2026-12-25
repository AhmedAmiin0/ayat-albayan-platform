import { meetingRoomName } from '@ab/schedule';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { queries, TEACHER } from '@/modules/teaching/classroom/classroom.fakes';
import {
  MEETING_ID,
  MEETING_TOKEN,
  meetingQueries,
  NOW,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { InternalMeetingJoinService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.join.service';
import type { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';
import { admissionOf, recorder } from '@/modules/teaching/classroom/moderation/moderation.fakes';

// The three ways into a meeting whose room is on Agora (docs/81 §2).

const servers = { admit: vi.fn(async () => ({ on: 'agora' as const })) };
const take = vi.fn(async ({ identity }: { identity: string }) => ({
  agora: { app_id: 'app-1', uid: 7, identity, pass: 'pass-1' },
  token: 'agora-token',
}));
let rec: ReturnType<typeof recorder>;
const joins = () =>
  new InternalMeetingJoinService(
    meetingQueries() as unknown as InternalMeetingsRepo,
    new PublicJoinLimit(),
    admissionOf({ q: queries(), rec, servers, seats: { take } }),
  );
const engines = ['agora'] as const;

beforeEach(() => {
  vi.clearAllMocks();
  rec = recorder();
});

const WAYS = [
  ['staff', () => joins().staff({ user: TEACHER, id: MEETING_ID, engines }, NOW)],
  [
    'the shared link',
    () =>
      joins().guest({ token: MEETING_TOKEN, ip: '1.1.1.1', body: { name: 'ضيف' }, engines }, NOW),
  ],
  [
    'an invited student',
    () => joins().invitee({ meetingId: MEETING_ID, name: 'سلمى', key: 'portal:g', engines }, NOW),
  ],
] as const;

describe('internal meeting on Agora', () => {
  it.each(WAYS)('%s: the seat, no URL, and nothing is recorded', async (_way, join) => {
    const r = await join();
    expect(r).toMatchObject({ url: '', token: 'agora-token', recording: 'off' });
    expect(r.agora).toMatchObject({ uid: 7, pass: 'pass-1' });
    expect(rec.startFor).not.toHaveBeenCalled();
    const asked = { room: meetingRoomName(MEETING_ID), engines };
    expect(servers.admit).toHaveBeenCalledWith(expect.objectContaining(asked), NOW);
  });
});
