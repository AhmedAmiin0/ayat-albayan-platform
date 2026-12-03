import type { Program } from '@ab/shared';
import type { LessonKind } from '@/modules/platform/google-sync/writers/calendar/event-format';
import type { ReportSource } from './google-sync.source';

interface KindFacts {
  makeupOf: string | null;
  rulePackage: string | null | undefined;
}

interface ManagedRow {
  platform_origin: boolean | null;
}

type ReportFields = ReportSource['report'];

interface ReportRead extends ReportFields {
  id: string;
  student_id: string;
  status: string;
  pdf_path: string | null;
  pdf_status: string | null;
  version: number;
}

interface ReportParts {
  rep: ReportRead;
  lesson: { starts_at: string; meeting_link: string | null };
  student: { name: string; program: Program | null };
  teacher: { display_name_ar: string } | null;
  seq: { seq: number | null } | null;
  imported: readonly unknown[] | null;
}

interface Read {
  error: { message: string } | null;
}

export const readFailed = (what: string, error: { message: string }) =>
  new Error(`google ${what} read failed: ${error.message}`);

/** A trial rule wins over a makeup; any other lesson is a package lesson. */
export function lessonKind(facts: KindFacts): LessonKind {
  if (facts.rulePackage === 'trial') return 'trial';
  return facts.makeupOf ? 'makeup' : 'package';
}

/** A lesson in the managed view is the platform's to write; origin only when it says so. */
export function managedFlags(row: ManagedRow | null): { origin: boolean; managed: boolean } {
  return { origin: row?.platform_origin === true, managed: row !== null };
}

/** Only a submitted report that no import created is exported. */
export function isExportable(status: string, imported: readonly unknown[] | null): boolean {
  return status === 'submitted' && (imported ?? []).length === 0;
}

/** Throws the first failed read, named. */
export function assertReads(reads: readonly (readonly [string, Read])[]): void {
  const failed = reads.find(([, res]) => res.error !== null);
  if (failed?.[1].error) throw readFailed(failed[0], failed[1].error);
}

/** A report with its lesson and student found, as the Drive and Sheets writers need it. */
export function toReportSource(p: ReportParts): ReportSource {
  return {
    reportId: p.rep.id,
    studentId: p.rep.student_id,
    studentName: p.student.name,
    studentProgram: p.student.program,
    teacherName: p.teacher?.display_name_ar ?? '',
    startsAt: p.lesson.starts_at,
    meetingLink: p.lesson.meeting_link,
    seq: p.seq?.seq ?? null,
    report: p.rep,
    pdfPath: p.rep.pdf_path,
    pdfReady: p.rep.pdf_status === 'ready',
    version: p.rep.version,
    exportable: isExportable(p.rep.status, p.imported),
  };
}
