import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type { PortalMeetingRef } from '@ab/shared';
import type { OpenMeetingRow, OpenMeetingsOf } from './portal-meetings.types';

const MEETING = 'id, title, created_at, starts_at, planned_end_at, ends_at, cancelled_at, revoked';
/** Far more meetings than one student has open or ahead in two days. */
const LIMIT = 50;

/** Service role; the caller passes only a student PortalScopes gave the login. */
@Injectable()
export class PortalMeetingsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** On the meeting's list as a student; an invitee taken off it (cancelled) is not. */
  async invited(input: PortalMeetingRef): Promise<boolean> {
    const found = rows(
      await this.db
        .from('meeting_invitees')
        .select('id')
        .eq('meeting_id', input.meetingId)
        .eq('kind', 'student')
        .eq('student_id', input.studentId)
        .neq('status', 'cancelled')
        .limit(1),
    );
    return found.length > 0;
  }

  /** The student's live invitations to meetings that may be open now or open soon. */
  async open(input: OpenMeetingsOf): Promise<OpenMeetingRow[]> {
    const instant = `and(starts_at.is.null,created_at.gte.${input.instantSince})`;
    const ahead = `and(planned_end_at.gte.${input.endsAfter},starts_at.lt.${input.startsBefore})`;
    const found = rows(
      await this.db
        .from('meeting_invitees')
        .select(`meeting:meetings!inner(${MEETING})`)
        .eq('kind', 'student')
        .eq('student_id', input.studentId)
        .neq('status', 'cancelled')
        .eq('meeting.revoked', false)
        .is('meeting.ends_at', null)
        .is('meeting.cancelled_at', null)
        .or(`${instant},${ahead}`, { referencedTable: 'meeting' })
        .order('created_at', { ascending: false })
        .limit(LIMIT),
    );
    return found.map((row) => row.meeting);
  }
}
