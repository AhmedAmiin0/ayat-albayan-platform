import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import { vi } from 'vitest';
import type { PushService, PushTarget } from '@/common/push/push.service';
import { MeetingLivePush } from '@/modules/teaching/classroom/live/meeting-live/meeting-live.push';
import type { MeetingLiveRepo } from '@/modules/teaching/classroom/live/meeting-live/meeting-live.repo';
import type { LiveMeeting } from '@/modules/teaching/classroom/live/meeting-live/meeting-live.types';

// Tests only: a meeting 12:00–13:00 UTC with one invited child, both of its logins as sign-in
// leaves them, over a fake repo and push.

export const MEETING = '00000000-0000-4000-8000-0000000000e1';
export const INVITEE = '00000000-0000-4000-8000-0000000000f1';
export const STUDENT = '00000000-0000-4000-8000-0000000000c1';
export const GUARDIAN_LOGIN = 'c0000000-0000-4000-8000-000000000004';
export const CHILD_LOGIN = 'c0000000-0000-4000-8000-000000000005';

export const aMeeting = (over: Partial<LiveMeeting> = {}): LiveMeeting => ({
  id: MEETING,
  created_at: '2026-10-05T09:00:00.000Z',
  starts_at: '2026-10-05T12:00:00.000Z',
  planned_end_at: '2026-10-05T13:00:00.000Z',
  ends_at: null,
  cancelled_at: null,
  revoked: false,
  students: [
    {
      ...{ id: STUDENT, name: 'سلمى', tz: 'Asia/Riyadh', profile_id: CHILD_LOGIN },
      guardian: { profile_id: GUARDIAN_LOGIN, tz: 'Africa/Cairo' },
    },
  ],
  ...over,
});

export function fakeMeetingLive(meeting: LiveMeeting | null) {
  const repo = {
    meeting: vi.fn(async () => meeting),
    joinWindow: vi.fn(async () => DEFAULT_JOIN_WINDOW),
  };
  const send = vi.fn(async (_target: PushTarget) => undefined);
  const service = { notifyProfiles: send } as unknown as PushService;
  return { push: new MeetingLivePush(repo as unknown as MeetingLiveRepo, service), repo, send };
}
