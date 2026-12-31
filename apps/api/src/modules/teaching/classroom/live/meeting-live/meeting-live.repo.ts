import type { JoinWindowConfig } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe } from '@/common/db/errors';
import { FAMILY_STUDENT_SELECT } from '@/common/push/family-readers';
import { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import type { LiveMeeting } from './meeting-live.types';

const MEETING =
  'id, created_at, starts_at, planned_end_at, ends_at, cancelled_at, revoked, ' as const;
const INVITEES = `invitees:meeting_invitees(student:students(${FAMILY_STUDENT_SELECT}))` as const;

/** A meeting and the families of its student invitees (service role). */
@Injectable()
export class MeetingLiveRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(InternalMeetingsRepo) private readonly meetings: InternalMeetingsRepo,
  ) {}

  joinWindow(): Promise<JoinWindowConfig> {
    return this.meetings.joinWindow();
  }

  /** Its invitees who are not cancelled, or only the one named. */
  async meeting(id: string, inviteeId?: string): Promise<LiveMeeting | null> {
    const read = this.db
      .from('meetings')
      .select(`${MEETING}${INVITEES}`)
      .eq('id', id)
      .eq('invitees.kind', 'student')
      .neq('invitees.status', 'cancelled');
    const one = inviteeId ? read.eq('invitees.id', inviteeId) : read;
    const data = maybe(await one.maybeSingle());
    if (!data) return null;
    const { invitees, ...meeting } = data;
    return { ...meeting, students: invitees.flatMap((i) => i.student ?? []) };
  }
}
