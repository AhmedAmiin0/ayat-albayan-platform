import { errorMessage } from '@ab/core';
import { roomEnded } from '@ab/schedule';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { RoomCloser } from '@/modules/teaching/classroom/live/max-duration/room-closer';
import { lessonTarget } from '@/modules/teaching/classroom/recordings/recording-target';

/**
 * A room someone comes into after its end: a token outlives the end, LiveKit makes the room again
 * for it, and Agora lets it in once the short ban of the end is over. Never throws: the webhook
 * must acknowledge.
 */
@Injectable()
export class EndedRooms {
  private readonly log = new Logger(EndedRooms.name);

  constructor(
    @Inject(ClassroomRepo) private readonly lessons: Pick<ClassroomRepo, 'lesson'>,
    @Inject(RoomCloser) private readonly closer: Pick<RoomCloser, 'configured' | 'close'>,
    @Inject(InternalMeetingsService)
    private readonly meetings: Pick<InternalMeetingsService, 'closeIfEnded'>,
  ) {}

  meeting(id: string, now: Date): Promise<void> {
    return this.meetings.closeIfEnded(id, now);
  }

  /** true: the lesson was ended for everyone, and its room is being closed again. */
  async closedAgain(lessonId: string, now: Date): Promise<boolean> {
    const isOver = await this.lessons
      .lesson(lessonId)
      .then((lesson) => lesson !== null && roomEnded(lesson), this.warnOf(`lesson ${lessonId}`));
    if (isOver && this.closer.configured) this.close(lessonId, now);
    return isOver;
  }

  /** Not waited for: a webhook has seconds to answer. */
  private close(lessonId: string, now: Date): void {
    const failed = this.warnOf(`close ended lesson room ${lessonId}`);
    void this.closer.close(lessonTarget(lessonId), now).catch(failed);
  }

  private warnOf(what: string): (e: unknown) => false {
    return (e) => {
      this.log.warn(`${what}: ${errorMessage(e)}`);
      return false;
    };
  }
}
