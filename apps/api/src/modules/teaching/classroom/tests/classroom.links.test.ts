import { linkRowOf } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  CONFIG,
  LESSON_ID,
  queries,
  STUDENT_ID,
} from '@/modules/teaching/classroom/classroom.fakes';
import { firstWebOrigin } from '@/modules/teaching/classroom/classroom.config';
import type { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { FamilyJoinLinks } from '@/modules/teaching/classroom/family-link/family-join.links';
import { FAMILY_SECRET } from '@/modules/teaching/classroom/family-link/family-link.fakes';
import {
  MEETING_ID,
  meetingQueries,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import type { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { JoinLinkCopyService } from '@/modules/teaching/classroom/join/join-link.copy.service';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { MeetingInviteFlow } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.flow';
import type { MeetingInviteSender } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.sender';
import type { MeetingInviteesRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitees.repo';
import { http } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { StudentLinkAdminService } from '@/modules/teaching/classroom/student-link/student-link.admin.service';
import { studentLinkQueries } from '@/modules/teaching/classroom/student-link/student-link.fakes';
import type { StudentLinkRepo } from '@/modules/teaching/classroom/student-link/student-link.repo';

// docs/72 Part 6: every classroom link the api sends, built with the production origins, sits in
// the shared links table, so Android keeps opening the browser for it.
const ORIGIN = firstWebOrigin('https://app.ayatalbayan.com,https://family.ayatalbayan.com');
const SHARED = { audience: 'shared', app: null, claimed: false };
const NOW = new Date('2026-10-05T10:00:00Z');
const CLOSES = '2026-10-05T19:00:00Z';

describe('classroom links against the links table', () => {
  it('builds every link on the staff web origin, the first of WEB_ORIGIN', () => {
    expect(ORIGIN).toBe('https://app.ayatalbayan.com');
  });

  it("a family's lesson join link is the shared guest /join/", () => {
    const links = new FamilyJoinLinks(FAMILY_SECRET, ORIGIN);
    const { url } = links.issue({ lessonId: LESSON_ID, studentId: STUDENT_ID, closesAt: CLOSES });
    expect(linkRowOf(url)).toMatchObject({ ...SHARED, prefix: '/join/' });
  });

  it('a copied student join link is the shared guest /join/', async () => {
    const teachers = { idByProfile: vi.fn(async () => null) };
    const copy = new JoinLinkCopyService(
      queries() as unknown as ClassroomRepo,
      teachers as unknown as TeachersRepo,
      ORIGIN,
    );
    const { url } = await copy.url({ lessonId: LESSON_ID, user: ADMIN });
    expect(linkRowOf(url)).toMatchObject({ ...SHARED, prefix: '/join/' });
  });

  it("a student's own room link is the shared /s/", async () => {
    const audit = { record: vi.fn().mockResolvedValue(undefined) };
    const admin = new StudentLinkAdminService(
      studentLinkQueries() as unknown as StudentLinkRepo,
      audit as unknown as AuditService,
      ORIGIN,
    );
    const { url } = await admin.issue({ studentId: STUDENT_ID, actorId: ADMIN.id });
    expect(linkRowOf(url)).toMatchObject({ ...SHARED, prefix: '/s/' });
  });

  it('a meeting link and a personal invitation are the shared /m/', async () => {
    const meetings = new InternalMeetingsService(
      meetingQueries() as unknown as InternalMeetingsRepo,
      new LivekitApi(CONFIG, http()),
      ORIGIN,
    );
    const { url } = await meetings.newLink({ user: ADMIN, id: MEETING_ID }, NOW);
    expect(linkRowOf(url)).toMatchObject({ ...SHARED, prefix: '/m/' });
    const flow = new MeetingInviteFlow(
      {} as MeetingInviteesRepo,
      {} as MeetingInviteSender,
      ORIGIN,
    );
    expect(linkRowOf(flow.linkOf('tok'))).toMatchObject({ ...SHARED, prefix: '/m/' });
  });

  it('matches no row on an origin outside the table', () => {
    const links = new FamilyJoinLinks(FAMILY_SECRET, 'https://evil.example');
    const { url } = links.issue({ lessonId: LESSON_ID, studentId: STUDENT_ID, closesAt: CLOSES });
    expect(linkRowOf(url)).toBeNull();
  });
});
