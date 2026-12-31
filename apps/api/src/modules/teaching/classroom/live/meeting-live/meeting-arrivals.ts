import { joinRoleSchema } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { roleOfIdentity } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.token';
import { MeetingLivePush } from './meeting-live.push';
import type { MeetingEntry } from './meeting-live.types';

/** Whose arrival starts the meeting for its families. */
const STARTS = z.record(joinRoleSchema, z.boolean()).readonly().decode({
  admin: true,
  teacher: true,
  assistant: true,
  sales: true,
  guest: false,
  guardian: false,
});

const isStaff = (identity: string): boolean => {
  const role = roleOfIdentity(identity);
  return role !== null && STARTS[role];
};

/** Someone entered a meeting's room: an ended one is closed again, else staff tell the families. */
@Injectable()
export class MeetingArrivals {
  constructor(
    @Inject(InternalMeetingsService) private readonly meetings: InternalMeetingsService,
    @Inject(MeetingLivePush) private readonly push: MeetingLivePush,
  ) {}

  /** Neither step throws; the pushes are not waited for, so the webhook answers LiveKit. */
  async joined({ meetingId, identity }: MeetingEntry, now: Date): Promise<void> {
    await this.meetings.closeIfEnded(meetingId, now);
    if (isStaff(identity)) void this.push.staffEntered(meetingId, now);
  }
}
