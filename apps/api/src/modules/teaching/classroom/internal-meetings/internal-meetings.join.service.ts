import {
  guestJoinSchema,
  meetingRoomName,
  meetingState,
  meetingWindow,
  publicMeetingViewSchema,
  type PublicMeetingView,
  type RoomJoinResult,
} from '@ab/schedule';
import { ForbiddenException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns';
import { parseOrThrow } from '@/common/http/http';
import { assertWindowOpen } from '@/modules/teaching/classroom/join/join-gate';
import type { Entering, InviteeJoin, LinkJoin, StaffJoin } from './internal-meetings.join.types';
import { InternalMeetingsRepo, type MeetingRow } from './internal-meetings.repo';
import { hashMeetingToken, looksLikeMeetingToken, meetingRoleOf } from './internal-meetings.token';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';
import { newIdentity } from '@/modules/teaching/classroom/livekit/livekit-token';
import { meetingTarget } from '@/modules/teaching/classroom/recordings/recording-target';
import { RoomAdmission, ttlOf } from '@/modules/teaching/classroom/join/room-admission';

/** 410 meeting_ended: the meeting was ended or the row was revoked. */
export const meetingEnded = (): HttpException =>
  new HttpException({ code: 'meeting_ended', message: 'meeting_ended' }, HttpStatus.GONE);

type PlannedMeeting = Pick<MeetingRow, 'starts_at' | 'planned_end_at'>;

/** When a planned meeting is held, as the join window reads a lesson; null: it has no times. */
export const plannedTimes = ({ starts_at, planned_end_at: ends_at }: PlannedMeeting) =>
  starts_at && ends_at ? { starts_at, ends_at } : null;

/** Internal meeting join: every join ensures recording; nobody is blocked (migration 212). */
@Injectable()
export class InternalMeetingJoinService {
  constructor(
    private readonly queries: InternalMeetingsRepo,
    private readonly limit: PublicJoinLimit,
    private readonly admission: RoomAdmission,
  ) {}

  /** 503 classroom_not_configured, 404 meeting_not_found, 410 meeting_ended, 403 no staff role. */
  async staff(input: StaffJoin, now = new Date()): Promise<RoomJoinResult> {
    this.admission.livekit();
    const meeting = await this.queries.byId(input.id);
    if (!meeting) throw notFound('meeting_not_found');
    const role = meetingRoleOf(input.user, meeting);
    if (!role) throw new ForbiddenException();
    await this.assertOpen(meeting, now);
    const name = ((await this.queries.profileName(input.user.id)) ?? role).slice(0, 30);
    return this.mint({ meeting, role, name, engines: input.engines }, now);
  }

  /**
   * GET /meetings/by-link/:token (staff login): the meeting behind a shared link, so a signed-in
   * staff member who opens /m/<token> enters with their own role (pen, board, screen share), never
   * as a guest. 404 link_invalid, 403 no staff role in it.
   */
  async idByLink(input: { user: AuthUser; token: string }): Promise<{ id: string }> {
    const meeting = await this.byToken(input.token);
    if (!meetingRoleOf(input.user, meeting)) throw new ForbiddenException();
    return { id: meeting.id };
  }

  /** GET /public/meetings/:token (no login): 404 link_invalid, 429. Never touches LiveKit. */
  async view(input: { token: string; ip: string }, now = new Date()): Promise<PublicMeetingView> {
    this.limit.assertRead({ ip: input.ip, token: input.token }, now.getTime());
    const meeting = await this.byToken(input.token);
    const win = await this.queries.joinWindow();
    const opens = meetingWindow(meeting, now, win)?.opens_at ?? null;
    const state = meetingState(meeting, now, win);
    const view = { title: meeting.title, state, starts_at: meeting.starts_at, opens_at: opens };
    return asResponse(publicMeetingViewSchema, view);
  }

  /** 429, 503 classroom_not_configured, 400 name, 404 link_invalid, 410 meeting_ended. */
  async guest(input: LinkJoin, now = new Date()): Promise<RoomJoinResult> {
    this.limit.assert({ ip: input.ip, token: input.token }, now.getTime());
    this.admission.livekit();
    const { name } = parseOrThrow(guestJoinSchema, input.body);
    const meeting = await this.byToken(input.token);
    await this.assertOpen(meeting, now);
    return this.mint({ meeting, role: 'guest', name, engines: input.engines }, now);
  }

  /**
   * An invited student from the family app (docs/72 Part 7 item 8): the caller checked the login
   * owns the student and the student is on the meeting's list; `key` is the login's limit bucket.
   * A guest like the personal link's, since the link's token is never stored in clear.
   * 429, 503 classroom_not_configured, 404 meeting_not_found, 410 meeting_ended | join_closed, 403.
   */
  async invitee(input: InviteeJoin, now = new Date()): Promise<RoomJoinResult> {
    this.limit.assert({ ip: input.key, token: input.meetingId }, now.getTime());
    this.admission.livekit();
    const meeting = await this.queries.byId(input.meetingId);
    if (!meeting) throw notFound('meeting_not_found');
    await this.assertOpen(meeting, now);
    const name = input.name.slice(0, 30);
    return this.mint({ meeting, role: 'guest', name, engines: input.engines }, now);
  }

  /**
   * 410 meeting_ended once ended / cancelled / revoked; a scheduled meeting also follows the lesson
   * window (R-MEET-01): 403 join_not_open_yet (with opens_at) before it, 410 join_closed after it.
   */
  private async assertOpen(meeting: MeetingRow, now: Date): Promise<void> {
    const untimed = { ...meeting, starts_at: null, planned_end_at: null };
    if (meetingState(untimed, now) === 'ended') throw meetingEnded();
    const times = plannedTimes(meeting);
    if (times) assertWindowOpen(times, now, await this.queries.joinWindow());
  }

  /** The shared link, or an invitee's personal link (migration 411). */
  private async byToken(token: string): Promise<MeetingRow> {
    if (!looksLikeMeetingToken(token)) throw notFound('link_invalid');
    const hash = hashMeetingToken(token);
    const meeting = (await this.queries.byHash(hash)) ?? (await this.queries.byInviteHash(hash));
    if (!meeting) throw notFound('link_invalid');
    return meeting;
  }

  private async mint(input: Entering, now: Date): Promise<RoomJoinResult> {
    const { meeting, role, name, engines = [] } = input;
    const room = meetingRoomName(meeting.id);
    const person = { room, role, name, identity: newIdentity(role), ttlSeconds: ttlOf({ role }) };
    const seat = await this.admission.seat({ ...person, engines }, now);
    const recording = this.admission.recordingOf(seat, meetingTarget(meeting.id), now);
    return { ...seat, room, role, recording };
  }
}
