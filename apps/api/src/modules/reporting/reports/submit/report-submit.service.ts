import type { Json } from '@ab/db';
import { reportBlock, type ReportSubmit, type ReportView } from '@ab/shared';
import type { Attendance, Program } from '@ab/catalog';
import { Injectable, NotFoundException } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { ReportFollowUp } from './report-follow-up';
import { ReportGate } from '@/modules/reporting/reports/shared/report-gate';
import { callerActor, type ReportCaller } from '@/modules/reporting/reports/shared/report-access';
import {
  reportView,
  submitColumns,
  type FormColumns,
} from '@/modules/reporting/reports/report.mapper';
import type { ReportLessonRow, ReportRow } from '@/modules/reporting/reports/report-row';
import { ReportsRepo } from '@/modules/reporting/reports/shared/reports.repo';
import { submitPayload } from './submit-plan';
import { followUpNames, submitAttendance } from './submit-checks';

interface SubmitInput {
  id: string;
  form: ReportSubmit;
  user: ReportCaller;
}
interface RetryInput {
  id: string;
  user: ReportCaller;
}
type Editable = Awaited<ReturnType<ReportGate['editable']>> & { user: ReportCaller };
/** What a v1 or v2 form sends, as the submit writes it. content: v2 only. */
interface SubmitWrite {
  expectedVersion: number;
  attendance: Attendance | null | undefined;
  program: Program | undefined;
  columns: FormColumns;
  content?: Json;
}

/**
 * POST /reports/:id/submit (docs/11 §4 R3; R-REP-02/03/04): first submit or an edit in one
 * transaction (submit_report), then the balance alerts and the PDF builder. Also R12 PDF retry.
 */
@Injectable()
export class ReportSubmitService {
  constructor(
    private readonly gate: ReportGate,
    private readonly queries: ReportsRepo,
    private readonly followUp: ReportFollowUp,
  ) {}

  async submit({ id, form, user }: SubmitInput): Promise<ReportView> {
    const editable = await this.gate.editable(id, user);
    assertForm(editable.row, 1);
    const write = {
      expectedVersion: form.expectedVersion,
      attendance: form.attendance,
      program: form.program,
    };
    return this.write({ ...editable, user }, { ...write, columns: submitColumns(form) });
  }

  /**
   * The submit itself, for both forms: checks (version, lesson, attendance, program), one
   * transaction (submit_report, or submit_report_content with v2 content), then the follow-up.
   */
  async write({ row, ctx, user }: Editable, form: SubmitWrite): Promise<ReportView> {
    if (form.expectedVersion !== row.version) throw conflict('version_conflict');
    const lesson = await this.openLesson(row.lesson_id, ctx.now);
    const attendance = submitAttendance(form, row.program);
    const current = lesson.lesson_students.find((s) => s.student_id === row.student_id) ?? null;
    const payload = submitPayload({
      report: row,
      lesson,
      current,
      columns: form.columns,
      attendance,
      actor: callerActor(user),
      now: ctx.now,
      lateCancelHours: ctx.lateCancelHours,
    });
    await this.queries.submit(
      form.content === undefined ? payload : { ...payload, content: form.content },
    );
    await this.followUp.submitted(row, followUpNames(lesson, current));
    return this.view(row.id, user);
  }

  /** The report's lesson, 404 when gone, 409 while its state blocks a report. */
  private async openLesson(lessonId: string, now: Date): Promise<ReportLessonRow> {
    const lesson = await this.queries.lesson(lessonId);
    if (!lesson) throw new NotFoundException();
    const block = reportBlock({
      lessonStatus: lesson.status,
      lessonStartsAt: new Date(lesson.starts_at),
      now,
    });
    if (block) throw conflict(block);
    return lesson;
  }

  /** R12 (admin): a failed PDF goes back to pending; 409 pdf_not_failed otherwise. */
  async retryPdf({ id, user }: RetryInput): Promise<ReportView> {
    await this.gate.load(id, user);
    if (!(await this.queries.retryPdf(id))) throw conflict('pdf_not_failed');
    await this.followUp.renderPdf(id);
    return this.view(id, user);
  }

  private async view(id: string, user: ReportCaller): Promise<ReportView> {
    const saved = await this.queries.get(id);
    if (!saved) throw new NotFoundException();
    return reportView(saved, await this.gate.context(user));
  }
}

/**
 * The v1 routes write v1 reports, the v2 routes v2 ones (409 form_version_mismatch: refresh the
 * form).
 */
export function assertForm(row: Pick<ReportRow, 'form_version'>, version: 1 | 2): void {
  if (row.form_version !== version) throw conflict('form_version_mismatch');
}
