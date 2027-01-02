import {
  correctToSchema,
  lessonEventSchema,
  OUTCOME_CORRECTION_REASON,
  type CorrectTo,
  type StatusRouteEvent,
} from '@ab/schedule';
import { z } from 'zod';
import type { LessonChange } from '@/modules/teaching/scheduling';
import type { Commit } from '@/modules/teaching/lessons/store/lesson-store';
import { cancelChange } from '@/modules/teaching/lessons/status/transition';
import { outcomeChange, type OutcomeInput } from '@/modules/teaching/lessons/status/outcomes';

type Lesson = OutcomeInput['lesson'];
interface ChangeContext {
  now: Date;
  /** settings.late_cancel_hours: an excuse is counted per isChargeable, like any excuse. */
  lateCancelHours: number | null;
}

/** The event each correction is (the 409 on a lost compare-and-set names it). */
export const CORRECT_EVENT = z.record(correctToSchema, lessonEventSchema).readonly().decode({
  completed: 'complete',
  no_show: 'mark_no_show',
  excused: 'excuse',
  cancelled_by_teacher: 'cancel_by_teacher',
});

type Build = (lesson: Lesson, ctx: ChangeContext) => LessonChange;
const outcome =
  (to: 'completed' | 'no_show' | 'excused', event: StatusRouteEvent): Build =>
  (lesson, ctx) =>
    outcomeChange({ lesson, to, event, ...ctx });
const teacherCancelled: Build = (lesson, ctx) =>
  cancelChange(lesson, { by: 'teacher', reason: null, ...ctx });

/**
 * Each target's change: held / absent / excused record attendance; an excuse and a teacher's
 * cancellation are counted by the cancel rule (chargeable per isChargeable).
 */
const BUILD: Record<CorrectTo, Build> = {
  completed: outcome('completed', 'complete'),
  no_show: outcome('no_show', 'mark_no_show'),
  excused: outcome('excused', 'excuse'),
  cancelled_by_teacher: teacherCancelled,
};

interface CorrectionCommit {
  lesson: Lesson;
  to: CorrectTo;
  actorId: string;
}

/** Status correction: audited status_change with after.reason outcome_correction. */
export function correctionCommit(input: CorrectionCommit, ctx: ChangeContext): Commit {
  const { lesson, to, actorId } = input;
  const change = BUILD[to](lesson, ctx);
  const { to_status: status, chargeable } = change;
  return {
    change: { actor: actorId, changes: [change] },
    audit: {
      entity: 'lessons',
      entityId: lesson.id,
      action: 'status_change',
      before: { status: lesson.status },
      after: { status, chargeable, reason: OUTCOME_CORRECTION_REASON },
    },
    transition: { from: lesson.status, event: CORRECT_EVENT[to] },
  };
}
