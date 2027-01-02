import { meetingLinkPath, staffMeetingLinkPath } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { apiLinkOrigin } from '@/common/http/public-origin';
import {
  CLASSROOM_WEB_ORIGIN,
  FAMILY_WEB_ORIGIN,
} from '@/modules/teaching/classroom/classroom.config';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { MeetingInviteeRepo } from './meeting-invitee.repo';
import type { StoredInvitee } from './meeting-invitees.repo';

type StaffOwner = Pick<StoredInvitee, 'profile_id' | 'phone_e164'>;
type LinkOwner = StaffOwner & Pick<StoredInvitee, 'kind' | 'meeting_id' | 'student_id'>;

/** A meeting's links: the web's /m/<token>; a student's or a teacher's own may open an app. */
@Injectable()
export class MeetingLinks {
  constructor(
    @Inject(CLASSROOM_WEB_ORIGIN) private readonly origin: string,
    @Inject(FAMILY_WEB_ORIGIN) private readonly familyOrigin: string | null,
    @Inject(ClassroomSettings) private readonly settings: ClassroomSettings,
    @Inject(MeetingInviteeRepo) private readonly people: Pick<MeetingInviteeRepo, 'isTeacher'>,
  ) {}

  shared(token: string): string {
    return `${this.origin}/m/${token}`;
  }

  /** An invitee's personal link, new or resent: the one their app opens, else the shared shape. */
  async personal(invitee: LinkOwner, token: string): Promise<string> {
    const own =
      invitee.kind === 'student' ? this.family(invitee, token) : this.staff(invitee, token);
    return (await own) ?? this.shared(token);
  }

  /**
   * A teacher's: under the api host, whose /join/ the installed staff app claims (docs/72 Part 6).
   * null for everyone else, as an app without the newest script opens /join/ for a teacher alone,
   * and while the api has no public address.
   */
  async staff(invitee: StaffOwner, token: string): Promise<string | null> {
    const origin = apiLinkOrigin();
    const opens = origin !== null && (await this.people.isTeacher(invitee));
    return opens ? `${origin}${staffMeetingLinkPath(token)}` : null;
  }

  /**
   * A student's is on the family host only while settings.family_meeting_links_in_app is on and
   * that host is known (docs/81 §6).
   */
  private async family(invitee: LinkOwner, token: string): Promise<string | null> {
    const { meeting_id: meetingId, student_id: studentId } = invitee;
    if (!studentId || !this.familyOrigin) return null;
    const { family_meeting_links_in_app: inApp } = await this.settings.read();
    return inApp ? `${this.familyOrigin}${meetingLinkPath({ token, meetingId, studentId })}` : null;
  }
}
