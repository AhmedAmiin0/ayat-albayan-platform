import { lessonRoomName } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { forbidden } from '@/common/http/errors';
import {
  CLASSROOM_CLOUD_CONFIG,
  CLASSROOM_CONFIG,
  ClassroomRepo,
  classroomConfigOf,
  ModerationRepo,
  notConfigured,
  principalOf,
  type ClassroomConfigSource,
  type JoinLesson,
} from '@/modules/teaching/classroom';
import { joinOfToken } from './room-token';
import { roomOpen } from './room.rules';

interface PagesCaller {
  lessonId: string;
  token: string;
  now: Date;
}

/** One answer for every refusal: the caller learns nothing about other lessons or books. */
export const refused = () => forbidden('book_pages_refused');
const deny = (): never => {
  throw refused();
};

/**
 * A page reader is a participant of the lesson's own LiveKit room (its join token, whatever its
 * age), admitted there and not removed since, while the room's join window is open by server
 * time; 403 book_pages_refused otherwise.
 */
@Injectable()
export class RoomGate {
  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly config: ClassroomConfigSource,
    private readonly classroom: ClassroomRepo,
    private readonly moderation: ModerationRepo,
    @Inject(CLASSROOM_CLOUD_CONFIG) private readonly cloud: ClassroomConfigSource,
  ) {}

  async lessonOf(input: PagesCaller): Promise<JoinLesson> {
    const join = this.joinOf(input);
    const [lesson, win, admitted] = await Promise.all([
      this.classroom.lesson(input.lessonId),
      this.classroom.joinWindow(),
      this.admitted(input.lessonId, join.identity),
    ]);
    const open = lesson !== null && admitted && roomOpen({ lesson, now: input.now, win });
    return open ? lesson : deny();
  }

  /** The token's room and identity, whichever server signed it; only for this lesson's room. */
  private joinOf(input: PagesCaller): { room: string; identity: string } {
    const cfg = classroomConfigOf(this.config);
    if (!cfg) throw notConfigured();
    const cloud = classroomConfigOf(this.cloud);
    const join =
      joinOfToken(cfg, input.token, input.now) ??
      (cloud && joinOfToken(cloud, input.token, input.now));
    return join?.room === lessonRoomName(input.lessonId) ? join : deny();
  }

  /** The room let this identity in, and its login or link was not removed from it since. */
  private async admitted(lessonId: string, identity: string): Promise<boolean> {
    const row = await this.moderation.participant(lessonId, identity);
    const principal = row ? principalOf(row) : null;
    return principal !== null && !(await this.moderation.isBlocked(lessonId, principal));
  }
}
