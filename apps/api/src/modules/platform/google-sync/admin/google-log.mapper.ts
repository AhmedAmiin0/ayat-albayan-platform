import {
  GOOGLE_SKIP_REASONS,
  googlePlannedRequestSchema,
  type GoogleSyncItemView,
} from '@ab/catalog';
import { z } from 'zod';
import { TZ } from '@/modules/platform/google-sync/google-format';
import { localDate } from '@/modules/platform/google-sync/writers/sheets/sheet-dates';
import type { LogNames, LogRow } from './google-log.types';

const skipReason = z.enum(GOOGLE_SKIP_REASONS).nullable().catch(null);
const plannedOrNull = googlePlannedRequestSchema.nullable().catch(null);

/** A row about one student names that student; a lesson row names everyone in the lesson. */
function studentIds(r: LogRow, names: LogNames): string[] {
  if (r.student_id) return [r.student_id];
  return (names.lesson?.lesson_students ?? []).map((s) => s.student_id);
}

/** A summary row spans the whole sheet, so it carries no lesson date. */
function dateOf(r: LogRow, { lesson }: LogNames): string {
  if (!lesson || r.kind === 'summary_row') return '';
  return localDate(lesson.starts_at, TZ);
}

export function logView(r: LogRow, names: LogNames): GoogleSyncItemView {
  const who = studentIds(r, names)
    .map((id) => names.people.get(id))
    .filter(Boolean)
    .join('، ');
  return {
    id: r.id,
    kind: r.kind,
    state: r.state,
    skip_reason: skipReason.parse(r.skip_reason),
    subject: [who, dateOf(r, names)].filter(Boolean).join(' · '),
    google_id: r.google_id,
    attempts: r.attempts,
    last_error: r.last_error,
    planned: plannedOrNull.parse(r.planned),
    updated_at: new Date(r.updated_at).toISOString(),
  };
}
