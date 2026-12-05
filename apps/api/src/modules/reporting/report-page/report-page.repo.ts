import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError } from '@/common/db/errors';
import { packageNOf, slotPackagesOf } from '@/modules/reporting/report-pdf';
import { ownershipOf } from '@/modules/sales/sales';
import type { PageFacts, PageKey, PageReportRow } from './report-page.types';

const REPORT =
  'id, public_id, lesson_id, student_id, teacher_id, status, version, form_version, attendance, program, recited, new_memorization, revision, theory, grade_recitation, grade_memorization, grade_revision, grade_tajweed, grade_engagement, grade_commitment, grade_overall, notes, homework, next_plan, content, submitted_at, edited_at, sent_at, pdf_status, pdf_path, attachments:report_attachments(id, storage_path, mime, size, created_at)' as const;

/**
 * The live page's reads (service role; ReportReaders decides who sees what). Separate reads, not
 * one embed: lesson_reports reaches students only through the composite FK to lesson_students.
 */
@Injectable()
export class ReportPageRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** A SUBMITTED report by its public id or its uuid; null for a draft or an unknown key. */
  async report(key: PageKey): Promise<PageReportRow | null> {
    const column = key.by === 'public' ? 'public_id' : 'id';
    const data = maybe(await this.db
      .from('lesson_reports')
      .select(REPORT)
      .eq(column, key.value)
      .eq('status', 'submitted')
      .maybeSingle());
    return data;
  }

  /** The lesson, the student (with the family's accounts), the teacher and the lesson number. */
  async facts(
    row: Pick<PageReportRow, 'lesson_id' | 'student_id' | 'teacher_id'>,
  ): Promise<PageFacts | null> {
    const pair = { lesson_id: row.lesson_id, student_id: row.student_id };
    const [lesson, student, teacher, packageN, packages] = await Promise.all([
      this.db
        .from('lessons')
        .select('starts_at, ends_at, teacher_id, rule:schedule_rules(package)')
        .eq('id', row.lesson_id)
        .maybeSingle(),
      this.db
        .from('students')
        .select('name, code, tz, profile_id, guardian:guardians(id, profile_id, phone_e164)')
        .eq('id', row.student_id)
        .maybeSingle(),
      this.db
        .from('teachers')
        .select('id, display_name_ar, profile_id, phone_e164, status')
        .eq('id', row.teacher_id)
        .maybeSingle(),
      packageNOf(this.db, pair),
      slotPackagesOf(this.db, row.student_id),
    ]);
    for (const res of [lesson, student, teacher]) if (res.error) throw pgError(res.error);
    if (!lesson.data || !student.data || !teacher.data) return null;
    const people = { student: student.data, teacher: teacher.data };
    return { lesson: lesson.data, ...people, packageN, packages };
  }

  /** Whether the student is one an assistant owns (SalesRepo.ownership: her leads and brought). */
  async owns(profileId: string, studentId: string): Promise<boolean> {
    return (await ownershipOf(this.db, profileId)).studentIds.includes(studentId);
  }
}
