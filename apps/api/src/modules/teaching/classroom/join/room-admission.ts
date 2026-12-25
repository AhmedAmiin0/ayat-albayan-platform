import { heldOnMeet, isFamilySide, lessonRoomName, type JoinRole, type RoomJoinResult, type RoomTarget } from '@ab/schedule';
import { HttpException, HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import type { EngineAware } from '@/modules/teaching/classroom/engines/client-engines.types';
import { JoinServer, type RoomSeat, type SeatAsk } from '@/modules/teaching/classroom/livekit/servers';
import { newIdentity } from '@/modules/teaching/classroom/livekit/livekit-token';
import { ModerationRepo, principalColumns, type Principal } from '@/modules/teaching/classroom/moderation/moderation.repo';
import { RecordingStarter } from '@/modules/teaching/classroom/recordings/recording.starter';
import { lessonTarget } from '@/modules/teaching/classroom/recordings/recording-target';
import type { RoomLesson } from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';

interface Admission extends EngineAware {
  lessonId: string;
  role: JoinRole;
  name: string;
  principal: Principal;
  ttlSeconds?: number;
}

/**
 * A guest's token connects for this long at most (LiveKit refreshes it while they stay connected),
 * so a removed guest cannot reconnect with a token they kept (the next join is refused).
 */
export const GUEST_TOKEN_TTL_S = 15 * 60;

/** A guest's or guardian's lifetime is capped; staff get what they asked (else the default). */
export const ttlOf = (input: { role: JoinRole; ttlSeconds?: number }): number | undefined =>
  isFamilySide(input.role)
    ? Math.min(input.ttlSeconds ?? GUEST_TOKEN_TTL_S, GUEST_TOKEN_TTL_S)
    : input.ttlSeconds;

/** 403 removed_from_room: this login or link was removed from the lesson's room. */
const removedFromRoom = (): HttpException =>
  new HttpException({ code: 'removed_from_room', message: 'removed_from_room' }, HttpStatus.FORBIDDEN);

/**
 * The last step of every join, staff and guest alike, once the caller is known to belong: refuse
 * a removed principal, tell a trial lesson's room it has no text chat and a Meet lesson's room it
 * has no shared mushaf page, mint the token (fresh identity), record the participant (a removal
 * finds them by identity), and make sure the lesson is being recorded.
 */
@Injectable()
export class RoomAdmission {
  private readonly log = new Logger(RoomAdmission.name);

  constructor(
    @Inject(JoinServer) private readonly server: JoinServer,
    private readonly moderation: ModerationRepo,
    private readonly recorder: RecordingStarter,
    private readonly settings: ClassroomSettings,
  ) {}

  /** 503 classroom_not_configured when LIVEKIT_* are not set. */
  livekit(): LivekitEnv {
    return this.server.local();
  }

  /** On the server this room is on, picked at its first join (docs/80, docs/82). */
  seat(ask: SeatAsk, now: Date): Promise<RoomSeat> {
    return this.server.seat(ask, now);
  }

  async admit(input: Admission, now: Date): Promise<RoomJoinResult> {
    this.livekit();
    const [blocked, flags, settings] = await Promise.all([
      this.moderation.isBlocked(input.lessonId, input.principal),
      this.moderation.roomFlags(input.lessonId),
      this.settings.read(),
    ]);
    if (blocked) throw removedFromRoom();
    const room = lessonRoomName(input.lessonId);
    const { role, name, engines = [] } = input;
    const identity = newIdentity(role);
    const seat = await this.seat({ room, role, name, identity, ttlSeconds: ttlOf(input), engines }, now);
    await this.moderation.addParticipant({
      lesson_id: input.lessonId,
      identity,
      role,
      name,
      joined_at: now.toISOString(),
      ...principalColumns(input.principal),
    });
    // chat: false in a trial lesson; the clients hide and drop the text chat (tools/livekit/README.md).
    // meet ignores a student's own link override: a staff join belongs to no single student.
    const meet = heldOnMeet(flags.mode, flags.link, settings.meeting_link_auto);
    const recording = this.recordingOf(seat, lessonTarget(input.lessonId), now);
    return { ...seat, room, role, recording, chat: !flags.trial, meet };
  }

  /** The lesson with who is inside its room now: a join after the end may come back (join-gate). */
  roomLessons(ids: readonly string[]): Promise<RoomLesson[]> {
    return this.moderation.roomLessons(ids);
  }

  /**
   * Any join (staff or guest, lesson or meeting) makes sure the room is being recorded; idempotent
   * (one running row per room). Fire and forget: the join never waits for (or fails on) it. 'off'
   * when RECORDING_S3_* or LiveKit are missing (the room warns the admin), and always on Agora,
   * where nothing is recorded (docs/82 §1).
   */
  recordingOf(seat: RoomSeat, target: RoomTarget, now: Date): 'on' | 'off' {
    if (seat.agora) return 'off';
    this.recorder.startFor(target, now).catch((e: unknown) => this.log.warn(`recording: ${String(e)}`));
    return this.recorder.configured ? 'on' : 'off';
  }
}
