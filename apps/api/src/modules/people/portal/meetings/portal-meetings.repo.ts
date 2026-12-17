import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type { InvitedStudent } from './portal-meetings.types';

/** Service role; the caller passes only a student PortalScopes gave the login. */
@Injectable()
export class PortalMeetingsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** On the meeting's list as a student; an invitee taken off it (cancelled) is not. */
  async invited(input: InvitedStudent): Promise<boolean> {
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
}
