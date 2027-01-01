import { joinWindowConfig, roomNameOfStudent, type RoomJoinResult } from '@ab/schedule';
import { portalRunningMeetingSchema, type PortalRunningMeeting } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns';
import { PortalSettings } from '@/modules/people/portal/portal.settings';
import { PortalScopes } from '@/modules/people/portal/scope/portal-scope';
import { InternalMeetingJoinService } from '@/modules/teaching/classroom';
import { PortalMeetingsRepo } from './portal-meetings.repo';
import type { PortalMeetingCall, PortalRunningCall } from './portal-meetings.types';
import { maxMinutesOf, nextOpening, openMeetingsOf, runningMeeting } from './running-meeting';

/**
 * A meeting invite card's way in (docs/72 Part 7 item 8): another family's student is 404
 * student_not_found and a meeting the student is not invited to is 404 meeting_not_found, before
 * the meeting is read; the room rules are the meeting join's own.
 */
@Injectable()
export class PortalMeetingsService {
  constructor(
    @Inject(PortalScopes) private readonly scopes: PortalScopes,
    @Inject(PortalMeetingsRepo) private readonly repo: PortalMeetingsRepo,
    @Inject(InternalMeetingJoinService) private readonly joins: InternalMeetingJoinService,
    @Inject(PortalSettings) private readonly settings: PortalSettings,
  ) {}

  async join(call: PortalMeetingCall, now = new Date()): Promise<RoomJoinResult> {
    const student = await this.scopes.student(call.user, call.studentId);
    const ids = { studentId: student.id, meetingId: call.meetingId };
    if (!(await this.repo.invited(ids))) throw notFound('meeting_not_found');
    const name = roomNameOfStudent(student.name);
    const key = `portal:${call.user.id}`;
    return this.joins.invitee({ meetingId: call.meetingId, name, key }, now);
  }

  /** The meeting to offer in the student's chat (docs/81 §3), judged as the join judges it. */
  async running(call: PortalRunningCall, now = new Date()): Promise<PortalRunningMeeting> {
    const student = await this.scopes.student(call.user, call.studentId);
    const values = await this.settings.read();
    const maxMinutes = maxMinutesOf(values.meeting_max_minutes);
    const rules = { now, tz: student.tz, win: joinWindowConfig(values), maxMinutes };
    const rows = await this.repo.open(openMeetingsOf(student.id, rules));
    return asResponse(portalRunningMeetingSchema, {
      running: runningMeeting(rows, rules),
      next_opens_at: nextOpening(rows, rules),
      server_now: now.toISOString(),
    });
  }
}
