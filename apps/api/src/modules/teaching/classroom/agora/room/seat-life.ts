import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import type { Seat } from '@/modules/teaching/classroom/agora/seats';
import { AgoraUsage } from '@/modules/teaching/classroom/agora/usage';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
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
  constructor(
    @Inject(ClassroomRepo) private readonly lessons: Pick<ClassroomRepo, 'lesson' | 'joinWindow'>,
    @Inject(AgoraUsage) private readonly usage: Pick<AgoraUsage, 'hasLeft'>,
  ) {}

  /** 410 join_closed: the lesson was cancelled, or its window closed after this person left. */
  async of(seat: Seat, now: Date): Promise<TokenLife> {
    const { role } = seat;
    return { ttlSeconds: ttlOf({ role, ...(await this.inLesson(seat, now)) }) };
  }

  /** A meeting has no window: it is open until it ends. */
  private async inLesson({ room, uid }: Seat, now: Date): Promise<TokenLife> {
    const target = targetOfRoom(room);
    if (target?.kind !== 'lesson') return {};
    const [lesson, win] = await Promise.all([
      this.lessons.lesson(target.id),
      this.lessons.joinWindow(),
    ]);
    if (!lesson) throw httpError(HttpStatus.GONE, 'lesson_ended');
    assertLessonHeld(lesson);
    const isBack = pastEnd(lesson, { now }) && (await this.usage.hasLeft(uid));
    if (!isBack) return {};
    assertWindowOpen(lesson, now, win);
    return rejoinLife(lesson, { now, win });
  }
}
