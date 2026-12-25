import { lessonRoomName } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { forbidden } from '@/common/http/errors';
import {
  ClassroomRepo,
  ModerationRepo,
  principalOf,
  type JoinLesson,
} from '@/modules/teaching/classroom';
import { RoomCaller } from './room-caller';
import { roomOpen } from './room.rules';
import type { InRoom } from './room.types';

interface PagesCaller {
  lessonId: string;
  /** The room's credential: LiveKit's join token, or the pass of a seat on Agora. */
  token: string;
  now: Date;
}

/** One answer for every refusal: the caller learns nothing about other lessons or books. */
export const refused = () => forbidden('book_pages_refused');
const deny = (): never => {
  throw refused();
};

/**
 * A page reader is a participant of the lesson's own room (its LiveKit join token, whatever its
 * age, or its pass on Agora), admitted there and not removed since, while the room's join window
 * is open by server time; 403 book_pages_refused otherwise.
 */
@Injectable()
export class RoomGate {
  constructor(
    private readonly caller: RoomCaller,
    private readonly classroom: ClassroomRepo,
    private readonly moderation: ModerationRepo,
  ) {}

  async lessonOf(input: PagesCaller): Promise<JoinLesson> {
    const join = await this.joinOf(input);
    const [lesson, win, admitted] = await Promise.all([
      this.classroom.lesson(input.lessonId),
      this.classroom.joinWindow(),
      this.admitted(input.lessonId, join.identity),
    ]);
    const open = lesson !== null && admitted && roomOpen({ lesson, now: input.now, win });
    return open ? lesson : deny();
  }

  /** Whose credential it is; only for this lesson's room. */
  private async joinOf({ lessonId, token, now }: PagesCaller): Promise<InRoom> {
    const join = await this.caller.of(token, now);
    return join?.room === lessonRoomName(lessonId) ? join : deny();
  }

  /** The room let this identity in, and its login or link was not removed from it since. */
  private async admitted(lessonId: string, identity: string): Promise<boolean> {
    const row = await this.moderation.participant(lessonId, identity);
    const principal = row ? principalOf(row) : null;
    return principal !== null && !(await this.moderation.isBlocked(lessonId, principal));
  }
}
