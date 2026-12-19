import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import { RoomHooks } from '@/modules/teaching/classroom/live/room-hooks';
import type { RoomHook } from '@/modules/teaching/classroom/live/room-hooks.types';
import type { PresenceEvent } from '@/modules/teaching/classroom/live/room-presence.repo';
import { LessonCallPush } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.push';
import {
  calleeOfRing,
  isCalleeSide,
  isCallerSide,
} from '@/modules/teaching/classroom/live/lesson-call/lesson-call.rules';
import { hashRingToken } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.token';
import type { RoomPerson } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.types';
import { LessonCallRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-call.repo';
import { LessonRingRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-ring.repo';
import type { RingRow } from '@/modules/teaching/classroom/live/lesson-call/store/ring-row.schemas';

/** From the call screen: the ring's id and token, and the swipe's or the decline's outcome. */
interface TokenEnd {
  id: string;
  token: string;
  state: 'answered' | 'declined';
}

/** How a presence event ends a ring: who must it be, and what the ring becomes. */
interface PresenceEnd {
  matches: (ring: RingRow, p: RoomPerson) => boolean;
  state: 'answered' | 'cancelled';
}

const CALLEE_CAME: PresenceEnd = {
  matches: (ring, p) => isCalleeSide(calleeOfRing(ring), p),
  state: 'answered',
};
const CALLER_LEFT: PresenceEnd = { matches: isCallerSide, state: 'cancelled' };

/** Used, wrong and ended tokens answer alike: the route never says which (docs/79 §5). */
const ringEnded = () => httpError(410, 'ring_ended');

/**
 * Every way a ring ends (docs/79 §2): the swipe or the decline by token, the callee coming into the
 * room, the caller leaving it, the lesson ending for everyone, and the timeout. LessonRingRepo
 * ends a ring only from ringing, so whichever comes first wins and each ring gets one cancel.
 */
@Injectable()
export class LessonRingEnder implements OnModuleInit, RoomHook {
  constructor(
    @Inject(LessonRingRepo) private readonly rings: LessonRingRepo,
    @Inject(LessonCallRepo) private readonly people: LessonCallRepo,
    @Inject(LessonCallPush) private readonly push: LessonCallPush,
    @Inject(RoomHooks) private readonly hooks: RoomHooks,
  ) {}

  onModuleInit(): void {
    this.hooks.register(this);
  }

  /** 410 ring_ended unless this ring is still ringing and the token is its own. */
  async byToken(input: TokenEnd, now = new Date()): Promise<void> {
    const ring = await this.rings.byToken({
      id: input.id,
      tokenHash: hashRingToken(input.token),
      state: input.state,
      at: now.toISOString(),
    });
    if (!ring) throw ringEnded();
    await this.push.cancel(ring);
  }

  joined(e: PresenceEvent): Promise<void> {
    return this.onPresence(e, CALLEE_CAME);
  }

  left(e: PresenceEvent): Promise<void> {
    return this.onPresence(e, CALLER_LEFT);
  }

  async lessonEnded(lessonId: string, now = new Date()): Promise<void> {
    const at = now.toISOString();
    await this.cancelAll(await this.rings.lesson({ lessonId, state: 'cancelled', at }));
  }

  /** The per-minute pass: rings past their time are missed; the callee keeps a notice. */
  async expire(now = new Date()): Promise<number> {
    const missed = await this.rings.expired(now);
    await Promise.all(missed.map((r) => Promise.all([this.push.missed(r), this.push.cancel(r)])));
    return missed.length;
  }

  private async onPresence(e: PresenceEvent, how: PresenceEnd): Promise<void> {
    const ringing = await this.rings.ringing(e.lessonId);
    if (ringing.length === 0) return;
    const p = await this.people.participant(e.lessonId, e.identity);
    const ids = ringing.filter((r) => p !== null && how.matches(r, p)).map((r) => r.id);
    await this.cancelAll(await this.rings.ids({ ids, state: how.state, at: e.at }));
  }

  private async cancelAll(ended: readonly RingRow[]): Promise<void> {
    await Promise.all(ended.map((r) => this.push.cancel(r)));
  }
}
