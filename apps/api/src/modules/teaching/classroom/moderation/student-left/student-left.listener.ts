import { lessonRoomName } from '@ab/schedule';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { LessonEvents, type StudentLeft } from '@/common/infra/events/lesson-events';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { RoomPersonRepo } from '@/modules/teaching/classroom/moderation/room-person.repo';

/**
 * A student taken off a lesson whose room is open already leaves it: the lesson is another
 * family's now (R-SCH-13). Nothing is blocked, so a student who is added again gets in again.
 */
@Injectable()
export class StudentLeftListener implements OnModuleInit {
  constructor(
    private readonly events: LessonEvents,
    private readonly persons: RoomPersonRepo,
    private readonly livekit: LivekitApi,
  ) {}

  onModuleInit(): void {
    this.events.onStudentLeft((left) => this.disconnect(left));
  }

  /** Only the earliest lesson can have an open room: the others are weeks ahead. */
  private async disconnect({ firstLessonId: lessonId, studentId }: StudentLeft): Promise<void> {
    if (!lessonId || !this.livekit.configured) return;
    const principals = await this.persons.principalsOfStudent(lessonId, studentId);
    const identities = await this.persons.identitiesOf(lessonId, principals);
    const room = lessonRoomName(lessonId);
    await Promise.all(
      identities.map((identity) => this.livekit.revokeAndRemove({ room, identity })),
    );
  }
}
