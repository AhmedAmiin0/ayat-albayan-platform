import { roomNameOfStudent, type RoomJoinResult } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { PortalScopes } from '@/modules/people/portal/scope/portal-scope';
import { InternalMeetingJoinService } from '@/modules/teaching/classroom';
import { PortalMeetingsRepo } from './portal-meetings.repo';
import type { PortalMeetingCall } from './portal-meetings.types';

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
  ) {}

  async join(call: PortalMeetingCall, now = new Date()): Promise<RoomJoinResult> {
    const student = await this.scopes.student(call.user, call.studentId);
    const ids = { studentId: student.id, meetingId: call.meetingId };
    if (!(await this.repo.invited(ids))) throw notFound('meeting_not_found');
    const name = roomNameOfStudent(student.name);
    const key = `portal:${call.user.id}`;
    const { meetingId, engines } = call;
    return this.joins.invitee({ meetingId, name, key, engines }, now);
  }
}
