import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, pgError } from '@/common/db/errors';
import type { FormColumns } from '@/modules/reporting/reports/report.mapper';
import {
  REPORT_LESSON_SELECT,
  REPORT_SELECT,
  type ReportLessonRow,
  type ReportRow,
} from '@/modules/reporting/reports/report-row';
import { callSubmitReport } from '@/modules/reporting/reports/submit/report-rpc';
import type { SubmitPayload } from '@/modules/reporting/reports/submit/submit-plan';

/** Empty on a draft nobody has filled in (attendance and program are prefilled, so not listed). */
const UNTOUCHED = [
  'content', 'recited', 'new_memorization', 'revision', 'theory', 'notes', 'homework', 'next_plan',
  'grade_recitation', 'grade_memorization', 'grade_revision', 'grade_tajweed', 'grade_engagement',
  'grade_commitment', 'grade_overall',
] as const;

/** lesson_reports reads and writes (service role — the services guard every call). R-REP-01..04. */
@Injectable()
export class ReportsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async get(id: string): Promise<ReportRow | null> {
    const data = maybe(await this.db.from('lesson_reports').select(REPORT_SELECT).eq('id', id).maybeSingle());
    return data;
  }

  async byLesson(lessonId: string): Promise<ReportRow[]> {
    const { data, error } = await this.db
      .from('lesson_reports')
      .select(REPORT_SELECT)
      .eq('lesson_id', lessonId)
      .order('student_id');
    if (error) throw pgError(error);
    return data;
  }

  /** The lesson with its teacher and students (identity for the form, outcome for a submit). */
  async lesson(id: string): Promise<ReportLessonRow | null> {
    const data = maybe(await this.db.from('lessons').select(REPORT_LESSON_SELECT).eq('id', id).maybeSingle());
    return data;
  }

  /**
   * One draft per student on the lesson, created on first open (R-REP-04: unique (lesson_id,
   * student_id), `do nothing` → idempotent). Attendance already marked on the lesson is prefilled.
   */
  async ensureDrafts(
    lesson: ReportLessonRow,
    opts: { actorId: string | null; formVersion: 1 | 2 },
  ): Promise<void> {
    const { actorId, formVersion } = opts;
    const rows = lesson.lesson_students.map((s) => ({
      lesson_id: lesson.id,
      student_id: s.student_id,
      teacher_id: lesson.teacher_id,
      attendance: s.attendance,
      program: s.student?.program ?? null,
      created_by: actorId,
      form_version: formVersion,
    }));
    if (rows.length === 0) return;
    done(await this.db
      .from('lesson_reports')
      .upsert(rows, { onConflict: 'lesson_id,student_id', ignoreDuplicates: true }));
  }

  /**
   * report_form_v2 switched since these drafts were made: a draft nobody has touched yet (never
   * sent, nothing typed or graded) takes the current form. A started draft keeps its own.
   */
  async alignUntouched(lessonId: string, formVersion: 1 | 2): Promise<void> {
    let q = this.db
      .from('lesson_reports')
      .update({ form_version: formVersion })
      .eq('lesson_id', lessonId)
      .eq('status', 'draft')
      .eq('version', 0)
      .neq('form_version', formVersion);
    for (const column of UNTOUCHED) q = q.is(column, null);
    done(await q);
  }

  /** Autosave: only while still a draft. null = no draft row matched (missing or submitted). */
  async updateDraft(id: string, columns: FormColumns): Promise<ReportRow | null> {
    const data = maybe(await this.db
      .from('lesson_reports')
      .update(columns)
      .eq('id', id)
      .eq('status', 'draft')
      .select(REPORT_SELECT)
      .maybeSingle());
    return data;
  }

  /**
   * submit_report (migration 130): 409 version_conflict / lesson_cancelled / invalid_transition.
   */
  submit(payload: SubmitPayload): Promise<void> {
    return callSubmitReport(this.db, payload);
  }

  /** R12: failed → pending (compare-and-set); false when the PDF had not failed. */
  async retryPdf(id: string): Promise<boolean> {
    const { data, error } = await this.db
      .from('lesson_reports')
      .update({ pdf_status: 'pending', pdf_error: null })
      .eq('id', id)
      .eq('pdf_status', 'failed')
      .select('id');
    if (error) throw pgError(error);
    return data.length > 0;
  }

  /** A submitted report never asked for a PDF: request it (ReportPdfQueue default). */
  async requestPdf(id: string): Promise<void> {
    done(await this.db
      .from('lesson_reports')
      .update({ pdf_status: 'pending', pdf_error: null })
      .eq('id', id)
      .eq('status', 'submitted')
      .is('pdf_status', null));
  }

  /**
   * The report's files changed: a built or failed PDF is built again. A pending one already will
   * be, and one rendering now is left alone, since its worker finishes only the state it claimed.
   */
  async rerenderPdf(id: string): Promise<void> {
    done(await this.db
      .from('lesson_reports')
      .update({ pdf_status: 'pending', pdf_error: null })
      .eq('id', id)
      .eq('status', 'submitted')
      .in('pdf_status', ['ready', 'failed']));
  }
}
