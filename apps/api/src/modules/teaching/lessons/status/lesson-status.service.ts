import { applyLessonEvent, type LessonStatusRequest, type StatusRouteEvent } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, conflict, errorCode } from '@/common/http/errors';
import { LessonAccess } from '@/modules/teaching/lessons/store/lesson-access';
import { studentIdsOf, type LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { outcomeChange } from '@/common/rules/lesson-outcome';
import { invalidTransition } from './transition';

/** Outcomes that only make sense once the lesson has started; `excuse` is allowed any time. */
const AFTER_START: ReadonlySet<StatusRouteEvent> = new Set([
  'complete',
  'mark_late',
  'mark_no_show',
]);

/** actor null means the guardian's WhatsApp yes; anyLesson skips the admin-or-own-teacher rule. */
export interface ConfirmInput {
  lessonId: string;
  actor: AuthUser | null;
  anyLesson?: true;
}
export type StatusInput = LessonStatusRequest & { lessonId: string; actor: AuthUser };

const teacherAfterEnd = (actor: AuthUser, lesson: LessonRow): boolean =>
  actor.role === 'teacher' && Date.parse(lesson.ends_at) <= Date.now();

/** 400 student_not_in_lesson: a per-student outcome names only students of this lesson. */
const assertOnLesson = (lesson: LessonRow, students: StatusInput['students']): void => {
  const onLesson = new Set(studentIdsOf(lesson));
  if (students?.some((s) => !onLesson.has(s.studentId))) throw badRequest('student_not_in_lesson');
};

const audit = (lesson: LessonRow, opts: { action: string; after: object }) => ({
  entity: 'lessons',
  entityId: lesson.id,
  action: opts.action,
  before: { status: lesson.status },
  after: { ...opts.after },
});

/**
 * Confirm + attendance outcomes through the shared state machine, compare-and-set on status
 * (R-SCH-03, R-SCH-08, issue B2). Both return the lesson id; the controller maps the view.
 */
@Injectable()
export class LessonStatusService {
  constructor(
    private readonly store: LessonStore,
    private readonly access: LessonAccess,
    private readonly settings: LessonsSettings,
  ) {}

  /** Already confirmed stays unchanged; a guardian may answer yes twice. */
  async confirm({ lessonId, actor, anyLesson }: ConfirmInput): Promise<string> {
    const lesson = await this.store.get(lessonId);
    await this.assertMayConfirm(lesson, { actor, anyLesson });
    if (lesson.status === 'confirmed') return lesson.id;
    if (!applyLessonEvent(lesson.status, 'confirm'))
      throw invalidTransition(lesson.status, 'confirm');
    const actorId = actor?.id ?? null;
    const change = {
      id: lesson.id,
      from_status: lesson.status,
      to_status: 'confirmed' as const,
      confirmed_at: new Date().toISOString(),
      confirmed_by: actorId,
    };
    try {
      await this.store.commit({
        change: { actor: actorId, changes: [change] },
        audit: audit(lesson, { action: 'confirm', after: { status: 'confirmed' } }),
        transition: { from: lesson.status, event: 'confirm' },
      });
    } catch (e) {
      await this.rethrowUnlessConfirmed(lessonId, e);
    }
    return lesson.id;
  }

  /** Lost the compare-and-set: fine when someone else confirmed it meanwhile. */
  private async rethrowUnlessConfirmed(lessonId: string, e: unknown): Promise<void> {
    if (errorCode(e) !== 'invalid_transition') throw e;
    if ((await this.store.get(lessonId)).status !== 'confirmed') throw e;
  }

  /**
   * Admin or the lesson's own teacher (LessonAccess, 403); a teacher no longer once the lesson
   * ended (409 lesson_ended, docs/46 C4, as SalesLessonActions.confirm). The webhook (no actor)
   * and a route that already decided (`anyLesson`) skip it.
   */
  private async assertMayConfirm(
    lesson: LessonRow,
    o: Omit<ConfirmInput, 'lessonId'>,
  ): Promise<void> {
    const actor = o.actor;
    if (!actor || o.anyLesson) return;
    await this.access.assertCanTouch(actor, lesson);
    if (teacherAfterEnd(actor, lesson)) throw conflict('lesson_ended');
  }

  /**
   * complete | mark_late | mark_no_show | excuse → status, attendance and chargeable; `students`
   * gives one sibling of a group lesson their own outcome (R-STU-04). 400 student_not_in_lesson.
   */
  async changeStatus({ lessonId, event, students, actor }: StatusInput): Promise<string> {
    const lesson = await this.store.get(lessonId);
    await this.access.assertCanTouch(actor, lesson);
    const to = applyLessonEvent(lesson.status, event);
    if (!to) throw invalidTransition(lesson.status, event);
    const now = new Date();
    if (AFTER_START.has(event) && now < new Date(lesson.starts_at)) throw conflict('not_started');
    assertOnLesson(lesson, students);
    const { late_cancel_hours: lateCancelHours } = await this.settings.read();
    const change = outcomeChange({ lesson, to, event, students, now, lateCancelHours });
    await this.store.commit({
      change: { actor: actor.id, changes: [change] },
      audit: audit(lesson, {
        action: 'status_change',
        after: {
          status: to,
          chargeable: change.chargeable,
          ...(change.students ? { students: change.students } : {}),
        },
      }),
      transition: { from: lesson.status, event },
    });
    return lesson.id;
  }
}
