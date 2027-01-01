import { lessonRoomName } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { forbidden } from '@/common/http/errors';
import {
  ClassroomRepo,
  ModerationRepo,
  principalOf,
  type JoinLesson,
} from '@/modules/teaching/classroom';
import { RoomTokens } from './room-tokens';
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
    private readonly tokens: RoomTokens,
    private readonly classroom: ClassroomRepo,
    private readonly moderation: ModerationRepo,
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

  /** The token's room and identity; only for this lesson's room. */
  private joinOf(input: PagesCaller): { room: string; identity: string } {
    const join = this.tokens.joinOf(input.token, input.now);
    return join?.room === lessonRoomName(input.lessonId) ? join : deny();
  }

  /** The room let this identity in, and its login or link was not removed from it since. */
  private async admitted(lessonId: string, identity: string): Promise<boolean> {
    const row = await this.moderation.participant(lessonId, identity);
    const principal = row ? principalOf(row) : null;
    return principal !== null && !(await this.moderation.isBlocked(lessonId, principal));
  }
}
