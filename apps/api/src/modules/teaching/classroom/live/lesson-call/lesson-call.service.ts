import {
  joinWindowConfig,
  lessonCallRefusalSchema,
  lessonCallStateSchema,
  nextRingSeq,
  ringsLeft,
  type LessonCallRefusal,
  type LessonCallState,
  type RingStarted,
} from '@ab/schedule';
import { localDateIn } from '@ab/time';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { httpError } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns/as-response';
import type { DayRing } from '@/modules/teaching/classroom/live/lesson-call/store/ring-row.schemas';
import { LessonCallRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-call.repo';
import { LessonCallPush } from './lesson-call.push';
import { calleeInRoom, calleeOfSide, callRefusal } from './lesson-call.rules';
import { LessonCallSettings, type LessonCallSettingsValues } from './lesson-call.settings';
import { hashRingToken, newRingToken } from './lesson-call.token';
import type { CallSide, GateFacts } from './lesson-call.types';

/** The route doc's statuses: the gate's refusals are 403, the spent day 409 (docs/79 §5). */
const STATUS = z
  .record(lessonCallRefusalSchema, z.int())
  .readonly()
  .decode({ call_disabled: 403, call_window_closed: 403, already_in_room: 403, daily_limit: 409 });

const refused = (code: LessonCallRefusal) => httpError(STATUS[code], code);
const S_MS = 1000;

interface Context {
  facts: GateFacts;
  refusal: LessonCallRefusal | null;
  today: DayRing[];
  settings: LessonCallSettingsValues;
  day: string;
}

/**
 * Ring to join (docs/79 §2): the button's state and a press, both decided again on the server's
 * own clock. The day's count is the side's rings of that student on the academy's calendar day;
 * the table's unique day key has the last word when two presses race (409 daily_limit).
 */
@Injectable()
export class LessonCallService {
  constructor(
    @Inject(LessonCallRepo) private readonly repo: LessonCallRepo,
    @Inject(LessonCallSettings) private readonly settings: LessonCallSettings,
    @Inject(LessonCallPush) private readonly push: LessonCallPush,
  ) {}

  async state(side: CallSide, now = new Date()): Promise<LessonCallState> {
    const { facts, refusal, today, settings } = await this.context(side, now);
    return asResponse(lessonCallStateSchema, {
      server_now: now.toISOString(),
      can_ring: refusal === null,
      refusal,
      rings_left: ringsLeft(facts.used, facts.max),
      daily_max: facts.max,
      ring_seconds: settings.lesson_call_ring_seconds,
      last: today[0] ?? null,
    });
  }

  /** 403 call_disabled / call_window_closed / already_in_room, 409 daily_limit. */
  async ring(side: CallSide, now = new Date()): Promise<RingStarted> {
    const { facts, refusal, settings, day } = await this.context(side, now);
    const seq = nextRingSeq(facts.used, facts.max);
    if (refusal !== null || seq === null) throw refused(refusal ?? 'daily_limit');
    const token = newRingToken();
    const ringSeconds = settings.lesson_call_ring_seconds;
    const ring = await this.repo.insert({
      lesson_id: side.lesson.id,
      student_id: side.student.id,
      direction: side.direction,
      caller_profile_id: side.callerProfileId,
      academy_day: day,
      seq,
      decline_token_hash: hashRingToken(token),
      ends_at: new Date(now.getTime() + ringSeconds * S_MS).toISOString(),
    });
    await this.push.ring({ side, ring, token, ringSeconds });
    return { ring_id: ring.id, rings_left: ringsLeft(seq, facts.max), ends_at: ring.ends_at };
  }

  private async context(side: CallSide, now: Date): Promise<Context> {
    const settings = await this.settings.read();
    const day = localDateIn(now, settings.academy_timezone);
    const key = { studentId: side.student.id, direction: side.direction, day };
    const [inside, today] = await Promise.all([
      this.repo.inside(side.lesson.id),
      this.repo.today(key),
    ]);
    const facts: GateFacts = {
      enabled: settings.lesson_call_enabled,
      now,
      joinWindow: joinWindowConfig(settings),
      calleeInRoom: calleeInRoom(calleeOfSide(side), inside),
      used: today.length,
      max: settings.lesson_call_daily_max,
      academyAuto: settings.meeting_link_auto,
    };
    return { facts, refusal: callRefusal(side.lesson, facts), today, settings, day };
  }
}
