import type { PortalPrepare, PortalReport } from '@ab/shared';
import type { PortalRecordingRow, PortalReportRow, ReportTexts } from './portal-reports.repo';

/** The newest visible recording per lesson (rows come newest first). */
export function recordingByLesson(
  rows: readonly Pick<PortalRecordingRow, 'id' | 'lesson_id'>[],
): Map<string, string> {
  const byLesson = new Map<string, string>();
  for (const r of rows) if (!byLesson.has(r.lesson_id)) byLesson.set(r.lesson_id, r.id);
  return byLesson;
}

const teacherOf = (row: PortalReportRow): PortalReport['teacher'] => {
  const teacher = row.lesson?.teacher;
  if (!teacher) return null;
  return { display_name_ar: teacher.display_name_ar, display_name_en: teacher.display_name_en };
};

/** Whitelist: when, by whom (display names), and whether a recording may be opened. */
export function toPortalReport(
  row: PortalReportRow,
  recordings: ReadonlyMap<string, string>,
): PortalReport {
  return {
    id: row.id,
    lesson_id: row.lesson_id,
    lesson_starts_at: row.lesson?.starts_at ?? null,
    sent_at: row.sent_at ?? '',
    teacher: teacherOf(row),
    recording_id: recordings.get(row.lesson_id) ?? null,
  };
}

const textOf = (text: string | null | undefined): string | null => text?.trim() || null;

/** docs/50 §2: from the newest sent report; blank reads null. */
export function toPrepare(row: PortalReportRow, texts: ReportTexts | null): PortalPrepare {
  return {
    homework: textOf(texts?.homework),
    next_plan: textOf(texts?.next_plan),
    report_id: row.id,
    lesson_starts_at: row.lesson?.starts_at ?? null,
  };
}
