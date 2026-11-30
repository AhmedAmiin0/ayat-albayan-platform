import {
  canEditReport,
  editUntil,
  gradeScore,
  REPORT_RUBRICS,
  RUBRIC_COLUMN,
  type GradePoint,
  type PendingReportView,
  type ReportSummaryView,
  type Rubric,
  type StudentReportsResponse,
} from '@ab/shared';
import type { UserRole } from '@ab/catalog';
import { pageWindow } from '@ab/core';
import { studentIdLabel } from '@/common/db/student-label';
import { toPage } from '@/common/db/page';
import type { PageQuery } from '@/common/http/http';
import type { HistoryLesson, HistoryRow, PendingRow } from './report-history.queries';
import { iso } from '@/modules/reporting/reports/submit/report-form.mapper';
import { isAdmin } from '@/common/auth/roles';

interface HistoryParts {
  rows: readonly HistoryRow[];
  lessons: readonly HistoryLesson[];
  seq: ReadonlyMap<string, number>;
  page: PageQuery;
  /** The reader, now and settings.report_teacher_edit_minutes (docs/46 B7); none for sales. */
  window?: SummaryWindow;
}

interface SummaryWindow {
  role: UserRole | null;
  /** The reading teacher's teachers.id (null for admins): another teacher's report is closed. */
  teacherId: string | null;
  now: Date;
  minutes: number;
}

interface Joined {
  row: HistoryRow;
  lesson: HistoryLesson;
  at: number;
}

/** R5 (R-REP-05, D2): newest lesson first, the grade series oldest first. */
export function historyResponse(p: HistoryParts): StudentReportsResponse {
  const byId = new Map(p.lessons.map((l) => [l.id, l]));
  const joined: Joined[] = p.rows
    .flatMap((row) => {
      const lesson = byId.get(row.lesson_id);
      return lesson ? [{ row, lesson, at: Date.parse(lesson.starts_at) }] : [];
    })
    .sort((a, b) => a.at - b.at || a.row.id.localeCompare(b.row.id));
  const { from, to } = pageWindow(p.page);
  const items = [...joined]
    .reverse()
    .slice(from, to + 1)
    .map((j) => ({ ...summary(j, p.seq), ...editWindow(j.row, p.window) }));
  return { ...toPage(items, joined.length, p.page), series: joined.map(point) };
}

function summary({ row, lesson }: Joined, seq: ReadonlyMap<string, number>): ReportSummaryView {
  return {
    id: row.id,
    lesson_id: row.lesson_id,
    starts_at: iso(lesson.starts_at),
    lesson_no: seq.get(row.lesson_id) ?? null,
    teacher: lesson.teacher ?? { id: row.teacher_id, display_name_ar: '' },
    attendance: row.attendance,
    grade_overall: row.grade_overall,
    status: row.status,
    version: row.version,
    pdf_status: row.pdf_status,
    sent_at: row.sent_at,
  };
}

// A fake row may leave the column out: read it as never submitted, not an invalid date.
const instantOf = (at: string | null | undefined): Date | null => (at ? new Date(at) : null);
const isoOf = (at: Date | null): string | null => (at === null ? null : at.toISOString());
/** A teacher edits only her own report; admins keep the link to any. */
const ownsOrAdmin = (w: SummaryWindow, row: HistoryRow): boolean =>
  isAdmin(w) || row.teacher_id === w.teacherId;
const mayEdit = (w: SummaryWindow, row: HistoryRow): boolean => {
  const at = { submittedAt: instantOf(row.submitted_at), sentAt: instantOf(row.sent_at) };
  const window = { ...at, now: w.now, minutes: w.minutes };
  return w.role !== null && ownsOrAdmin(w, row) && canEditReport({ role: w.role, ...window });
};

/** can_edit / edit_until for the reader (R-REP-02, docs/46 B7); nothing without a window. */
function editWindow(row: HistoryRow, w: SummaryWindow | undefined): Partial<ReportSummaryView> {
  const submittedAt = instantOf(row.submitted_at);
  const base = { submitted_at: isoOf(submittedAt) };
  if (!w) return base;
  const until = editUntil({ submittedAt, minutes: w.minutes });
  return { ...base, can_edit: mayEdit(w, row), edit_until: isoOf(until) };
}

function point({ row, lesson }: Joined): GradePoint {
  const rubrics = Object.fromEntries(
    REPORT_RUBRICS.map((r) => [r, gradeScore(row[RUBRIC_COLUMN[r]])]),
  ) as Record<Rubric, number | null>;
  return {
    report_id: row.id,
    lesson_id: row.lesson_id,
    starts_at: iso(lesson.starts_at),
    overall: gradeScore(row.grade_overall),
    rubrics,
  };
}

/** R11: (lesson, student) pairs without a submitted report, oldest lesson first. */
export function pendingViews(rows: readonly PendingRow[]): PendingReportView[] {
  return rows
    .filter((r) => r.lesson_reports?.status !== 'submitted')
    .map((r) => ({
      lesson_id: r.lesson_id,
      starts_at: iso(r.lessons.starts_at),
      status: r.lessons.status,
      student: studentIdLabel(r.student),
      report_id: r.lesson_reports?.id ?? null,
    }))
    .sort(
      (a, b) =>
        Date.parse(a.starts_at) - Date.parse(b.starts_at) ||
        a.student.name.localeCompare(b.student.name, 'ar'),
    );
}
