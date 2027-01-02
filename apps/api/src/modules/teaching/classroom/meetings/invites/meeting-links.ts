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

type StaffOwner = Pick<StoredInvitee, 'meeting_id' | 'profile_id' | 'phone_e164'>;
type LinkOwner = StaffOwner & Pick<StoredInvitee, 'kind' | 'student_id'>;

/** Somebody to invite, whether their row is stored yet or not. */
interface Invited {
  kind: string;
  profileId: string | null;
  phone: string | null;
}

/** A meeting's links: the web's /m/<token>; a student's or a teacher's own may open an app. */
@Injectable()
export class MeetingLinks {
  constructor(
    @Inject(CLASSROOM_WEB_ORIGIN) private readonly origin: string,
    @Inject(FAMILY_WEB_ORIGIN) private readonly familyOrigin: string | null,
    @Inject(ClassroomSettings) private readonly settings: ClassroomSettings,
    @Inject(MeetingInviteeRepo) private readonly people: Pick<MeetingInviteeRepo, 'teachersAmong'>,
  ) {}

  shared(token: string): string {
    return `${this.origin}/m/${token}`;
  }

  /**
   * The teachers among them, for `personal` and `staff`: one read for the whole list, which the
   * caller makes before it stores anything, so that a failed read leaves nobody half invited. None
   * while the api has no public address; a family's number is never asked about.
   */
  async teachers(invitees: readonly Invited[]): Promise<ReadonlySet<string>> {
    if (apiLinkOrigin() === null) return new Set();
    const asked = invitees.filter((i) => i.kind !== 'student');
    return this.people.teachersAmong({
      profileIds: asked.map((i) => i.profileId).filter((id) => id !== null),
      phones: asked.map((i) => i.phone).filter((phone) => phone !== null),
    });
  }

  /** An invitee's personal link, new or resent: the one their app opens, else the shared shape. */
  async personal(
    invitee: LinkOwner,
    token: string,
    teachers: ReadonlySet<string>,
  ): Promise<string> {
    const own =
      invitee.kind === 'student'
        ? await this.family(invitee, token)
        : this.teacher(invitee, token, teachers);
    return own ?? this.shared(token);
  }

  /**
   * The link of someone picked from the staff names the meeting alone: whoever it is forwarded to
   * meets the staff sign-in, never a guest's seat. null for whom `teacher` names none.
   */
  staff(invitee: StaffOwner, teachers: ReadonlySet<string>): string | null {
    return this.teacher(invitee, invitee.meeting_id, teachers);
  }

  /**
   * A teacher's: under the api host, whose /join/ the installed staff app claims (docs/72 Part 6).
   * null for everyone else, as an app without the newest script opens /join/ for a teacher alone,
   * and while the api has no public address.
   */
  private teacher(invitee: StaffOwner, key: string, teachers: ReadonlySet<string>): string | null {
    const origin = apiLinkOrigin();
    const opens = teachers.has(invitee.profile_id ?? invitee.phone_e164 ?? '');
    return origin !== null && opens ? `${origin}${staffMeetingLinkPath(key)}` : null;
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
