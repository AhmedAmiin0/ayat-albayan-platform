import { meetingState, type RoomTarget } from '@ab/schedule';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { conflict, forbidden, httpError } from '@/common/http/errors';
import type { Seat } from '@/modules/teaching/classroom/agora/seats';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { meetingEnded } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.join.service';
import { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { assertNotEnded } from '@/modules/teaching/classroom/join/join-gate';
import { RoomServerRepo } from '@/modules/teaching/classroom/livekit/servers';
import {
  ModerationRepo,
  principalOf,
} from '@/modules/teaching/classroom/moderation/moderation.repo';
import { targetOfRoom } from '@/modules/teaching/classroom/recordings/recording-target';
import { passInvalid } from './pass-invalid';

/** What a read said of the room: throws 410 once it is over. */
type OpenCheck = (now: Date) => void;

const isAgora = (server: string | null): boolean => server === 'agora';

/** Is this seat's room still open, still on Agora, and its person still welcome? */
@Injectable()
export class SeatRoom {
  private readonly reads: Record<RoomTarget['kind'], (id: string) => Promise<OpenCheck>> = {
    lesson: (id) => this.lesson(id),
    meeting: (id) => this.meeting(id),
  };

  constructor(
    @Inject(ClassroomRepo) private readonly lessons: Pick<ClassroomRepo, 'lesson'>,
    @Inject(InternalMeetingsRepo) private readonly meetings: Pick<InternalMeetingsRepo, 'byId'>,
    @Inject(ModerationRepo)
    private readonly moderation: Pick<ModerationRepo, 'participant' | 'isBlocked'>,
    @Inject(RoomServerRepo) private readonly servers: Pick<RoomServerRepo, 'serverOf'>,
  ) {}

  /**
   * 403 removed_from_room, 410 lesson_ended or meeting_ended, 409 room_moved, in that order. The
   * planned end closes nothing here: who is inside may stay, as on LiveKit.
   */
  async assertWelcome(seat: Seat, now: Date): Promise<void> {
    const target = targetOfRoom(seat.room);
    if (target === null) throw passInvalid();
    const [blocked, assertOpen, server] = await Promise.all([
      this.isBlocked(target, seat.identity),
      this.reads[target.kind](target.id),
      this.servers.serverOf(seat.room),
    ]);
    if (blocked) throw forbidden('removed_from_room');
    assertOpen(now);
    if (!isAgora(server)) throw conflict('room_moved');
  }

  private async lesson(id: string): Promise<OpenCheck> {
    const lesson = await this.lessons.lesson(id);
    return (now) => {
      if (!lesson) throw httpError(HttpStatus.GONE, 'lesson_ended');
      assertNotEnded(lesson, now);
    };
  }

  private async meeting(id: string): Promise<OpenCheck> {
    const meeting = await this.meetings.byId(id);
    return (now) => {
      const untimed = meeting && { ...meeting, starts_at: null, planned_end_at: null };
      if (!untimed || meetingState(untimed, now) === 'ended') throw meetingEnded();
    };
  }

  /** The login or link of this identity was removed from the lesson; a meeting blocks nobody. */
  private async isBlocked({ kind, id }: RoomTarget, identity: string): Promise<boolean> {
    if (kind === 'meeting') return false;
    const row = await this.moderation.participant(id, identity);
    const principal = row && principalOf(row);
    return principal ? this.moderation.isBlocked(id, principal) : false;
  }
}
