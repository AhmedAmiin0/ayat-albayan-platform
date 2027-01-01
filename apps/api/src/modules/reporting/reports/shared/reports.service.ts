import {
  reportBlock,
  reportFormResponseSchema,
  reportViewSchema,
  type ReportDraft,
  type ReportFormResponse,
  type ReportView,
} from '@ab/shared';
import { countsOnPackage } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { conflict, notFound } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns';
import { formResponse } from '@/modules/reporting/reports/submit/report-form.mapper';
import { ReportGate } from './report-gate';
import { assertForm } from '@/modules/reporting/reports/submit/report-submit.service';
import { callerActor, type ReportCaller } from './report-access';
import { ReportLessonRepo } from './report-lesson.repo';
import { formColumns, reportView } from '@/modules/reporting/reports/report.mapper';
import { ReportsRepo } from './reports.repo';

type DraftInput = { id: string; form: Partial<ReportDraft>; user: ReportCaller };

/** Report form, read and autosave (docs/11 §4 R1, R2, R4; R-REP-01/02/04, issues A7, D1). */
@Injectable()
export class ReportsService {
  constructor(
    private readonly gate: ReportGate,
    private readonly queries: ReportsRepo,
    private readonly lessons: ReportLessonRepo,
  ) {}

  /**
   * R1: the lesson's identity (read-only) and one report per student, creating the drafts on first
   * open; v2 entries carry the student's memorization history. A cancelled or moved lesson has no
   * report → 409 lesson_cancelled, nothing created.
   */
  async form(lessonId: string, user: ReportCaller): Promise<ReportFormResponse> {
    const lesson = await this.queries.lesson(lessonId);
    if (!lesson) throw notFound('lesson_not_found');
    await this.gate.access.assertTeacherOf(user, lesson);
    const ctx = await this.gate.context(user);
    const block = reportBlock({
      lessonStatus: lesson.status,
      lessonStartsAt: new Date(lesson.starts_at),
      now: ctx.now,
    });
    if (block === 'lesson_cancelled') throw conflict(block);
    // report_form_v2: new drafts (and drafts nobody has touched) use the current form.
    const formVersion = ctx.formV2 ? 2 : 1;
    await this.queries.ensureDrafts(lesson, { actorId: callerActor(user), formVersion });
    await this.queries.alignUntouched(lesson.id, formVersion);
    const ids = lesson.lesson_students.map((s) => s.student_id);
    // The teacher of a group course sees nothing of a child's private package or recitation.
    const own = countsOnPackage(lesson.rule) ? ids : [];
    const [reports, numbers, packages] = await Promise.all([
      this.queries.byLesson(lesson.id),
      this.lessons.lessonNumbers(lesson, ids),
      this.lessons.packages(own),
    ]);
    const v2 = reports.filter((r) => r.form_version === 2 && own.includes(r.student_id));
    const memory =
      v2.length === 0
        ? new Map()
        : await this.lessons.memory(
            v2.map((r) => r.student_id),
            reports.map((r) => r.id),
          );
    const parts = { lesson, reports, numbers, packages, memory, ctx, block };
    return asResponse(reportFormResponseSchema, formResponse(parts));
  }

  /** R4. */
  async get(id: string, user: ReportCaller): Promise<ReportView> {
    const row = await this.gate.load(id, user);
    return asResponse(reportViewSchema, reportView(row, await this.gate.context(user)));
  }

  /**
   * R2 autosave: writes only the fields sent, last write wins. A submitted report is edited
   * through submit only (409 already_submitted).
   */
  async draft({ id, form, user }: DraftInput): Promise<ReportView> {
    const row = await this.gate.load(id, user);
    assertForm(row, 1);
    if (row.status !== 'draft') throw conflict('already_submitted');
    const saved = await this.queries.updateDraft(id, formColumns(form));
    if (!saved) throw conflict('already_submitted');
    return reportView(saved, await this.gate.context(user));
  }
}
