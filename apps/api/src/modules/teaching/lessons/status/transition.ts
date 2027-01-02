import { cancelBySchema, type CancelBy, type LessonStatus } from '@ab/catalog';
import {
  CANCEL_STATUS,
  countsOnPackage,
  isChargeable,
  lessonEventSchema,
  type LessonEvent,
} from '@ab/schedule';
import { z } from 'zod';
import type { LessonChange } from '@/modules/teaching/scheduling/change-set';
import { conflict } from '@/common/http/errors';
import type { Waiting } from '@/modules/teaching/lessons/store/leave-decision';
import { attendanceOfAll, type OutcomeInput } from './outcomes';
import { isWholeOpen, type MaybeTold } from './told-children';

/** 409 `{ code: 'invalid_transition', from, event }` (docs/10 §3). */
export const invalidTransition = (from: LessonStatus, event: LessonEvent) =>
  conflict('invalid_transition', { from, event });

/** 409 for a closed lesson, and the same for one that already holds a sent report. */
export function assertWholeOpen(lesson: MaybeTold, event: LessonEvent): void {
  if (!isWholeOpen(lesson)) throw invalidTransition(lesson.status, event);
}

/** Which event a cancellation is; a student's cancellation is an excuse (CANCEL_STATUS). */
export const CANCEL_EVENT = z.record(cancelBySchema, lessonEventSchema).readonly().decode({
  teacher: 'cancel_by_teacher',
  admin: 'cancel_by_admin',
  student: 'excuse',
});

export type CancelContext = {
  by: CancelBy;
  /** Null: a salesperson's cancellation without a reason (POST /sales/lessons/:id/cancel); the column stays as it was. */
  reason: string | null;
  now: Date;
  /** settings.late_cancel_hours; null = OFF (a student's cancellation never consumes). */
  lateCancelHours: number | null;
};

/**
 * One lesson's cancellation (R-SCH-07): status from CANCEL_STATUS, reason kept, and
 * lesson_students.chargeable from the shared isChargeable rule at the time of cancelling.
 */
export function cancelChange(lesson: OutcomeInput['lesson'], ctx: CancelContext): LessonChange {
  const to = CANCEL_STATUS[ctx.by];
  const { now: at, lateCancelHours } = ctx;
  const startsAt = new Date(lesson.starts_at);
  const chargeable =
    countsOnPackage(lesson.rule) && isChargeable({ status: to, startsAt, at, lateCancelHours });
  return {
    id: lesson.id,
    from_status: lesson.status,
    to_status: to,
    ...(ctx.reason === null ? {} : { cancel_reason: ctx.reason }),
    ...(to === 'excused' ? attendanceOfAll(lesson.rule, 'excused') : {}),
    chargeable,
  };
}

export interface CancelCommitInput {
  lesson: { id: string; status: LessonStatus };
  change: LessonChange;
  body: { by: CancelBy; reason: string | null };
  actorId: string;
  /** From the page of a leave. */
  waiting?: Waiting | undefined;
}

/**
 * LessonStore.commit input of one lesson's cancellation: the change, its audit row (`cancel`;
 * `extra` joins its `after`, e.g. the auto-held correction) and the transition for a lost race.
 */
export function cancelCommit(input: CancelCommitInput, extra: object = {}) {
  const { lesson, change, body, actorId } = input;
  const { by, reason } = body;
  return {
    change: { actor: actorId, changes: [change], ...input.waiting },
    audit: {
      entity: 'lessons',
      entityId: lesson.id,
      action: 'cancel',
      before: { status: lesson.status },
      after: { status: change.to_status, by, reason, chargeable: change.chargeable, ...extra },
    },
    transition: { from: lesson.status, event: CANCEL_EVENT[by] },
  };
}
