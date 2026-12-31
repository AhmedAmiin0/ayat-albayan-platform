import { meetingLinkPath } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import {
  CLASSROOM_WEB_ORIGIN,
  FAMILY_WEB_ORIGIN,
} from '@/modules/teaching/classroom/classroom.config';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import type { StoredInvitee } from './meeting-invitees.repo';

type LinkOwner = Pick<StoredInvitee, 'kind' | 'meeting_id' | 'student_id'>;

/** A meeting's links: the web's /m/<token>; a student's own may open the family app. */
@Injectable()
export class MeetingLinks {
  constructor(
    @Inject(CLASSROOM_WEB_ORIGIN) private readonly origin: string,
    @Inject(FAMILY_WEB_ORIGIN) private readonly familyOrigin: string | null,
    @Inject(ClassroomSettings) private readonly settings: ClassroomSettings,
  ) {}

  shared(token: string): string {
    return `${this.origin}/m/${token}`;
  }

  /**
   * An invitee's personal link, new or resent. A student's is on the family host only while
   * settings.family_meeting_links_in_app is on and that host is known (docs/81 §6).
   */
  async personal(invitee: LinkOwner, token: string): Promise<string> {
    const { meeting_id: meetingId, student_id: studentId } = invitee;
    if (invitee.kind !== 'student' || !studentId || !this.familyOrigin) return this.shared(token);
    const { family_meeting_links_in_app: inApp } = await this.settings.read();
    const path = meetingLinkPath({ token, meetingId, studentId });
    return inApp ? `${this.familyOrigin}${path}` : this.shared(token);
  }
}
