// Real meeting services over mocked queries (unit tests only; not shipped: *.fakes.ts).
import type { AcademySettings } from '@ab/settings';
import type { PushService } from '@/common/push/push.service';
import type { TeacherScopes } from '@/modules/messaging/inbox/teacher-threads/teacher-scope';
import type { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';
import type { ThreadMessagesRepo } from '@/modules/messaging/inbox';
import type { MessageSender } from '@/modules/messaging/whatsapp/sender/message.sender';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { meetingQueries } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import type { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { MeetingCreateDeps, MeetingCreateService } from './meeting-create.service';
import { MeetingInviteFlow } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.flow';
import { MeetingInvitePolicies } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.policy';
import { MeetingInviteSender } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.sender';
import type { MeetingInviteeRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitee.repo';
import { MeetingInviteeResolver } from '@/modules/teaching/classroom/meetings/invites/meeting-invitee.resolver';
import type { MeetingInviteesRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitees.repo';
import { meetingInviteMocks } from '@/modules/teaching/classroom/meetings/invites/meeting-invites.fakes';
import { MeetingLinks } from '@/modules/teaching/classroom/meetings/invites/meeting-links';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { readerOf } from '@/common/settings/settings.fakes';
import { MeetingInvitesDeps, MeetingInvitesService } from '@/modules/teaching/classroom/meetings/invites/meeting-invites.service';
import type { MeetingListRepo } from './meeting-list.repo';
import { MeetingListService } from './meeting-list.service';
import { MeetingScheduleDeps, MeetingScheduleService } from './meeting-schedule.service';
import { http } from '@/modules/teaching/classroom/moderation/moderation.fakes';

export const ORIGIN = 'https://app.example.test';
export const FAMILY_ORIGIN = 'https://family.example.test';

/** Every meeting service, wired as Nest would, over fresh mocks. */
export function meetingServices(settings: Partial<AcademySettings> = {}) {
  const mq = meetingQueries();
  const m = meetingInviteMocks();
  const post = http();
  const queries = mq as unknown as InternalMeetingsRepo;
  const invitees = m.invitees as unknown as MeetingInviteesRepo;
  const picks = m.picks as unknown as MeetingInviteeRepo;
  const sender = new MeetingInviteSender(
    m.push as unknown as PushService,
    m.threads as unknown as ThreadsRepo,
    m.sender as unknown as MessageSender,
    m.threads as unknown as ThreadMessagesRepo,
  );
  const reader = readerOf(ClassroomSettings, settings);
  const links = new MeetingLinks(ORIGIN, FAMILY_ORIGIN, reader, picks);
  const flow = new MeetingInviteFlow(invitees, sender, links);
  const resolver = new MeetingInviteeResolver(picks, new MeetingInvitePolicies(m.teacherScopes as unknown as TeacherScopes));
  const meetings = new InternalMeetingsService(queries, new LivekitApi(CONFIG, post), ORIGIN);
  return {
    mq,
    m,
    post,
    meetings,
    create: new MeetingCreateService(
      queries,
      new MeetingCreateDeps(resolver, flow, invitees, links),
    ),
    list: new MeetingListService(queries, m.lists as unknown as MeetingListRepo),
    schedule: new MeetingScheduleService(meetings, queries, new MeetingScheduleDeps(invitees, sender, resolver)),
    invites: new MeetingInvitesService(
      meetings,
      flow,
      new MeetingInvitesDeps(resolver, picks, invitees, links),
    ),
  };
}
export type MeetingServices = ReturnType<typeof meetingServices>;
