import type { RoomTarget, WindowTimes } from '@ab/schedule';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import type { Seat } from '@/modules/teaching/classroom/agora/seats';
import { AgoraUsage } from '@/modules/teaching/classroom/agora/usage';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import {
  meetingEnded,
  plannedTimes,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.join.service';
import { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import {
  assertLessonHeld,
  assertWindowOpen,
  rejoinLife,
} from '@/modules/teaching/classroom/join/join-gate';
import { ttlOf } from '@/modules/teaching/classroom/join/room-admission';
import { pastEnd } from '@/modules/teaching/classroom/live/max-duration/kept-rooms';
import { targetOfRoom } from '@/modules/teaching/classroom/recordings/recording-target';
import type { TokenLife } from './agora-room.types';

/**
 * How long a new token of a seat lives. A pass holds for hours, and Agora asks nobody who may come
 * in: without this, who left would walk back into a room that is closed to every new join.
 */
@Injectable()
export class SeatLife {
  private readonly times: Record<RoomTarget['kind'], (id: string) => Promise<WindowTimes | null>> =
    {
      lesson: (id) => this.lesson(id),
      meeting: (id) => this.meeting(id),
    };

  constructor(
    @Inject(ClassroomRepo) private readonly lessons: Pick<ClassroomRepo, 'lesson' | 'joinWindow'>,
    @Inject(InternalMeetingsRepo) private readonly meetings: Pick<InternalMeetingsRepo, 'byId'>,
    @Inject(AgoraUsage) private readonly usage: Pick<AgoraUsage, 'hasLeft'>,
  ) {}

  /** 410 join_closed: the lesson was cancelled, or the window closed after this person left. */
  async of(seat: Seat, now: Date): Promise<TokenLife> {
    const { role } = seat;
    return { ttlSeconds: ttlOf({ role, ...(await this.inRoom(seat, now)) }) };
  }

  /** Who is inside may stay past the end; who went out comes back only as a new join would. */
  private async inRoom({ room, uid }: Seat, now: Date): Promise<TokenLife> {
    const target = targetOfRoom(room);
    const times = target && (await this.times[target.kind](target.id));
    const isBack = times && pastEnd(times, { now }) && (await this.usage.hasLeft(uid));
    if (!isBack) return {};
    const win = await this.lessons.joinWindow();
    assertWindowOpen(times, now, win);
    return rejoinLife(times, { now, win });
  }

  private async lesson(id: string): Promise<WindowTimes> {
    const lesson = await this.lessons.lesson(id);
    if (!lesson) throw httpError(HttpStatus.GONE, 'lesson_ended');
    assertLessonHeld(lesson);
    return lesson;
  }

  /** One without times has no window: it is open until it ends. */
  private async meeting(id: string): Promise<WindowTimes | null> {
    const meeting = await this.meetings.byId(id);
    if (!meeting) throw meetingEnded();
    return plannedTimes(meeting);
  }
}
