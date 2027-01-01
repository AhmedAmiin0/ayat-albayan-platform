import type { Attendance, Grade, Program } from '@ab/catalog';
import { countsOnPackage } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { onPackage, PACKAGE_RULE } from '@/common/db/on-package';
import { packageNOf, seriesNumberOf, slotPackagesOf } from './file-name';
import type { PdfAttachmentRow } from './render/pdf-files.types';
import type { SlotPackage } from './render/pdf-model';
import { loadFamilyExtras, type FamilyExtras } from './v2/family-source';

const REPORT_COLUMNS =
  'id, lesson_id, student_id, teacher_id, attendance, program, recited, new_memorization, revision, theory, ' +
  'grade_recitation, grade_memorization, grade_revision, grade_tajweed, grade_engagement, ' +
  'grade_commitment, grade_overall, notes, homework, next_plan, version, form_version, content, submitted_at, sent_at, paper_quiet, public_id, ' +
  'attachments:report_attachments(id, mime, size, created_at)';

export interface ReportRow {
  id: string;
  lesson_id: string;
  student_id: string;
  teacher_id: string;
  attendance: Attendance | null;
  program: Program | null;
  recited: string | null;
  new_memorization: string | null;
  revision: string | null;
  theory: string | null;
  grade_recitation: Grade | null;
  grade_memorization: Grade | null;
  grade_revision: Grade | null;
  grade_tajweed: Grade | null;
  grade_engagement: Grade | null;
  grade_commitment: Grade | null;
  grade_overall: Grade | null;
  notes: string | null;
  homework: string | null;
  next_plan: string | null;
  version: number;
  /** 2 = the new form: the family report uses the v2 layout (v2/family-template.ts). */
  form_version: number;
  content: unknown;
  submitted_at: string | null;
  /** The family's report_ready went out (the sender stamps it); null before. */
  sent_at: string | null;
  /** A report that waited in a restored copy: it gets its PDF, and nobody is told again. */
  paper_quiet: boolean;
  /** The live page's opaque id (/report/<public_id>), the link templates' button. */
  public_id: string;
  /** The teacher's files, linked from the PDF; absent in fixtures that predate them. */
  attachments?: PdfAttachmentRow[];
}

/** Everything one report PDF and its message need, read with the service role. */
export interface ReportSource {
  report: ReportRow;
  /** trial: its rule's package is 'trial' (the CRM's report_trial_session, docs/19). */
  lesson: { starts_at: string; ends_at: string; trial?: boolean };
  student: { name: string; code: string; program: Program };
  guardian: { id: string; phone_e164: string; tz: string };
  /** phone_e164 / tz: report_ready_teacher (no phone: none sent). */
  teacher: { display_name_ar: string; phone_e164: string | null; tz: string };
  /** v_lesson_sequence.seq once the lesson is completed; in a group course its place there. */
  seq: number | null;
  /** Completed lessons before this one, read only when seq is null (lesson number fallback). */
  completedBefore: number;
  /** v_package_lessons.n: this lesson's place among the student's consuming lessons. */
  packageN: number | null;
  packages: SlotPackage[];
  /** v2 reports only: their content, the student's v2 history and the next lesson. */
  family?: FamilyExtras;
}

function must<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what} read failed: ${res.error.message}`);
  if (res.data === null) throw new Error(`${what} not found`);
  return res.data;
}

/**
 * Separate reads, not one embed: lesson_reports reaches students only through the composite FK to
 * lesson_students. A handful of reports a day makes seven small queries per PDF fine.
 */
@Injectable()
export class ReportPdfSource {
  constructor(@Inject(DB) private readonly db: Db) {}

  async load(reportId: string, now: Date): Promise<ReportSource | null> {
    const res = await this.db.from('lesson_reports').select(REPORT_COLUMNS).eq('id', reportId).maybeSingle();
    if (res.error) throw new Error(`report read failed: ${res.error.message}`);
    if (!res.data) return null;
    const report = res.data as unknown as ReportRow;
    const pair = { lesson_id: report.lesson_id, student_id: report.student_id };
    const [lesson, student, teacher, seq, packageN, packages] = await Promise.all([
      this.db.from('lessons').select('starts_at, ends_at, rule:schedule_rules(package, counted_on, series_id)').eq('id', report.lesson_id).maybeSingle(),
      this.db
        .from('students')
        .select('name, code, program, guardians(id, phone_e164, tz)')
        .eq('id', report.student_id)
        .maybeSingle(),
      this.db.from('teachers').select('display_name_ar, phone_e164, tz').eq('id', report.teacher_id).maybeSingle(),
      this.db.from('v_lesson_sequence').select('seq').match(pair).maybeSingle(),
      packageNOf(this.db, pair),
      slotPackagesOf(this.db, report.student_id),
    ]);
    const l = must(lesson, 'lesson');
    const s = must(student, 'student');
    const own = must({ data: seq.data ?? { seq: null }, error: seq.error }, 'sequence').seq;
    const seriesId = l.rule?.series_id ?? null;
    const isPrivate = countsOnPackage(l.rule);
    const inSeries = { id: report.lesson_id, series_id: seriesId };
    const n = isPrivate ? own : await seriesNumberOf(this.db, inSeries);
    return {
      report,
      lesson: { starts_at: l.starts_at, ends_at: l.ends_at, trial: l.rule?.package === 'trial' },
      // code is a generated column (never null); the type says nullable.
      student: { name: s.name, code: s.code ?? '', program: s.program },
      guardian: must({ data: s.guardians, error: null }, 'guardian'),
      teacher: must(teacher, 'teacher'),
      seq: n,
      completedBefore:
        isPrivate && n === null
          ? await this.completedBefore(report.student_id, l.starts_at)
          : 0,
      packageN,
      packages,
      ...(report.form_version === 2
        ? {
            family: await loadFamilyExtras(this.db, report, {
              startsAt: l.starts_at,
              now,
              seriesId,
            }),
          }
        : {}),
    };
  }

  /** Completed private lessons of the student before `startsAt` (R-LES-03 fallback). */
  private async completedBefore(studentId: string, startsAt: string): Promise<number> {
    const select = `lesson_id, lessons!inner(starts_at, status, ${PACKAGE_RULE})` as const;
    const read = this.db.from('lesson_students').select(select, { count: 'exact', head: true });
    const { count, error } = await onPackage(read, 'lessons')
      .eq('student_id', studentId)
      .eq('lessons.status', 'completed')
      .lt('lessons.starts_at', startsAt);
    if (error) throw new Error(`lesson count failed: ${error.message}`);
    return count ?? 0;
  }
}
