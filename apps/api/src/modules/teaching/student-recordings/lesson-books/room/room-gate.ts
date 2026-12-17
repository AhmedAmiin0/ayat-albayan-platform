import { lessonRoomName } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { forbidden } from '@/common/http/errors';
import {
  CLASSROOM_CONFIG,
  ClassroomRepo,
  classroomConfigOf,
  notConfigured,
  type ClassroomConfigSource,
  type JoinLesson,
} from '@/modules/teaching/classroom';
import { roomOfToken } from './room-token';
import { roomOpen } from './room.rules';

/** One answer for every refusal: the caller learns nothing about other lessons or books. */
export const refused = () => forbidden('book_pages_refused');
const deny = (): never => {
  throw refused();
};

/**
 * A page reader is a participant of the lesson's own LiveKit room (its join token), while the
 * room's join window is open by server time; 403 book_pages_refused otherwise.
 */
@Injectable()
export class RoomGate {
  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly config: ClassroomConfigSource,
    private readonly classroom: ClassroomRepo,
  ) {}

  async lessonOf(input: { lessonId: string; token: string; now: Date }): Promise<JoinLesson> {
    const cfg = classroomConfigOf(this.config);
    if (!cfg) throw notConfigured();
    const room = roomOfToken(cfg, input.token, input.now);
    if (room !== lessonRoomName(input.lessonId)) deny();
    const lesson = (await this.classroom.lesson(input.lessonId)) ?? deny();
    const win = await this.classroom.joinWindow();
    return roomOpen({ lesson, now: input.now, win }) ? lesson : deny();
  }
}
