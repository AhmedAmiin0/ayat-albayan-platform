import {
  portalRequestStatusSchema,
  type PortalLessonFamily,
  type PortalLessonRequest,
} from '@ab/shared';
import { countsOnPackage, isChargeable } from '@ab/schedule';
import type { PortalLessonRow, PortalRequestRow } from './portal-lessons.repo';

interface FamilyContext {
  /** The caller's student on the lesson (its own chargeable flag). */
  studentId: string;
  now: Date;
  /** settings.late_cancel_hours: null = the policy is off. */
  lateCancelHours: number | null;
  /** PortalLessonsRepo.requests of the lessons read. */
  requests: readonly PortalRequestRow[];
}

/** The lesson's newest family request, when it still waits or was declined (else none). */
export function latestRequest(
  rows: readonly PortalRequestRow[],
  lessonId: string,
): PortalLessonRequest | null {
  const own = rows.filter((r) => r.lesson_id === lessonId);
  const [last] = own.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const status = portalRequestStatusSchema.safeParse(last?.status).data;
  if (!last || !status) return null;
  return {
    id: last.id,
    status,
    proposed_starts_at: new Date(last.proposed_starts_at).toISOString(),
    note: last.note,
    decision_note: last.decision_note,
    decided_at: last.decided_at && new Date(last.decided_at).toISOString(),
  };
}

/**
 * More than one student, or a seat in a group course, also when the child is alone in it for now:
 * the family's buttons would act on the others' lesson too.
 */
export const isGroupLesson = (row: PortalLessonRow): boolean =>
  row.lesson_students.length > 1 || !countsOnPackage(row.rule);

/** Neither a seat of a group course nor a place given free ever uses the package. */
const mayCount = (row: PortalLessonRow, own: { counted?: boolean } | undefined): boolean =>
  countsOnPackage(row.rule) && own?.counted !== false;

/** `counts`: the cancel's own rule under late_cancel_hours; a seat never uses the package. */
export function familyOf(row: PortalLessonRow, ctx: FamilyContext): PortalLessonFamily {
  const excused = row.status === 'excused';
  const own = row.lesson_students.find((s) => s.student_id === ctx.studentId);
  const preview = isChargeable({
    status: 'excused',
    startsAt: new Date(row.starts_at),
    at: ctx.now,
    lateCancelHours: ctx.lateCancelHours,
  });
  return {
    counts: mayCount(row, own) && (excused ? (own?.chargeable ?? true) : preview),
    group: isGroupLesson(row),
    request: latestRequest(ctx.requests, row.id),
  };
}
