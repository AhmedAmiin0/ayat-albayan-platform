import { meetingRoomName } from '@ab/schedule';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgoraError } from '@/modules/teaching/classroom/agora';
import { CONFIG, TEACHER } from '@/modules/teaching/classroom/classroom.fakes';
import {
  agoraControl,
  roomControls,
} from '@/modules/teaching/classroom/engines/room-control.fakes';
import {
  MEETING_ID,
  meetingQueries,
  meetingRow,
  NOW,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import type { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { http } from '@/modules/teaching/classroom/moderation/moderation.fakes';

const ROOM = meetingRoomName(MEETING_ID);
const CLOSED = [
  ['closed', ROOM, 10],
  ['remembered', ROOM, NOW],
];
let mq: ReturnType<typeof meetingQueries>;
let post: ReturnType<typeof http>;

function meetings(fails?: AgoraError) {
  const { control, steps } = agoraControl({ seats: [], ...(fails && { fails }) });
  const rooms = roomControls(new LivekitApi(CONFIG, post), { stored: 'agora', agora: control });
  const repo = mq as unknown as InternalMeetingsRepo;
  return { steps, service: new InternalMeetingsService(repo, rooms, 'https://app.example.test') };
}

beforeEach(() => {
  mq = meetingQueries();
  post = http();
});

describe('a meeting whose room is on Agora', () => {
  it('ending it closes the channel, not a LiveKit room', async () => {
    const t = meetings();
    await t.service.end({ user: TEACHER, id: MEETING_ID }, NOW);
    await vi.waitFor(() => expect(t.steps).toEqual(CLOSED));
    expect(post).not.toHaveBeenCalled();
  });

  it('a join with a token from before the end closes it again', async () => {
    const t = meetings();
    mq.byId.mockResolvedValueOnce(meetingRow({ ends_at: '2026-10-05T09:30:00Z' }));
    await t.service.closeIfEnded(MEETING_ID, NOW);
    await vi.waitFor(() => expect(t.steps).toEqual(CLOSED));
  });

  it('a refusal of Agora never fails the end', async () => {
    const t = meetings(new AgoraError(500, 'internal'));
    await expect(t.service.end({ user: TEACHER, id: MEETING_ID }, NOW)).resolves.toBeUndefined();
    expect(mq.end).toHaveBeenCalledTimes(1);
  });
});
