import type { TablesInsert } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { isUniqueViolation, maybe, pgError } from '@/common/db/errors';
import type { Answer, FeedbackRow, PublicContext, RequestContext } from './feedback.types';

/**
 * lesson_feedback reads and writes for the request and the public form (service role; callers
 * guard).
 */
@Injectable()
export class FeedbackRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** null when the lesson does not exist or the student is not on it. */
  async requestContext(lessonId: string, studentId: string): Promise<RequestContext | null> {
    const lesson = maybe(
      await this.db
        .from('lessons')
        .select('status, teacher_id, rule_id')
        .eq('id', lessonId)
        .maybeSingle(),
    );
    if (!lesson) return null;
    const found = await this.lessonParties({ lessonId, studentId, ...lesson });
    return found && { lessonStatus: lesson.status, ...found };
  }

  async find(lessonId: string, studentId: string): Promise<FeedbackRow | null> {
    const data = maybe(
      await this.db
        .from('lesson_feedback')
        .select('*')
        .match({ lesson_id: lessonId, student_id: studentId })
        .maybeSingle(),
    );
    return data;
  }

  /**
   * Creates the pending row, or gives an unanswered one a new link (the old hash stops finding its
   * row, which revokes it). null = already answered: an answer is never reset.
   */
  async issue(row: TablesInsert<'lesson_feedback'>): Promise<FeedbackRow | null> {
    const created = await this.db.from('lesson_feedback').insert(row).select('*').single();
    if (!created.error) return created.data;
    if (!isUniqueViolation(created.error)) throw pgError(created.error);
    const { lesson_id, student_id, ...link } = row;
    const data = maybe(
      await this.db
        .from('lesson_feedback')
        .update(link)
        .match({ lesson_id, student_id })
        .is('submitted_at', null)
        .select('*')
        .maybeSingle(),
    );
    return data;
  }

  async byTokenHash(hash: string): Promise<PublicContext | null> {
    const row = maybe(
      await this.db.from('lesson_feedback').select('*').eq('token_hash', hash).maybeSingle(),
    );
    if (!row) return null;
    const [teacherName, guardian] = await Promise.all([
      this.teacherName(row.teacher_id),
      this.guardian(row.guardian_id),
    ]);
    return { row, teacherName, guardianPhone: guardian?.phone ?? '' };
  }

  /** The one write of an answer: only while unanswered, so a second submit finds nothing (null). */
  async answer(id: string, patch: Answer): Promise<FeedbackRow | null> {
    const data = maybe(
      await this.db
        .from('lesson_feedback')
        .update(patch)
        .eq('id', id)
        .is('submitted_at', null)
        .select('*')
        .maybeSingle(),
    );
    return data;
  }

  /** The student on the lesson, its teacher and guardian; null when one of them is missing. */
  private async lessonParties(q: {
    lessonId: string;
    studentId: string;
    rule_id: string | null;
    teacher_id: string;
  }): Promise<Omit<RequestContext, 'lessonStatus'> | null> {
    const [onLesson, trial, teacher, student] = await Promise.all([
      this.db
        .from('lesson_students')
        .select('student_id, attendance')
        .match({ lesson_id: q.lessonId, student_id: q.studentId })
        .maybeSingle(),
      this.isTrial(q.rule_id),
      this.db.from('teachers').select('id, display_name_ar').eq('id', q.teacher_id).maybeSingle(),
      this.db.from('students').select('id, name, guardian_id').eq('id', q.studentId).maybeSingle(),
    ]);
    const found = { onLesson: maybe(onLesson), teacher: maybe(teacher), student: maybe(student) };
    if (!found.onLesson || !found.teacher || !found.student) return null;
    const guardian = await this.guardian(found.student.guardian_id);
    if (!guardian) return null;
    return {
      attendance: found.onLesson.attendance,
      teacher: { id: found.teacher.id, name: found.teacher.display_name_ar },
      kind: trial ? 'trial' : 'subscription',
      student: { id: found.student.id, name: found.student.name },
      guardian,
    };
  }

  private async teacherName(id: string): Promise<string> {
    const data = maybe(
      await this.db.from('teachers').select('display_name_ar').eq('id', id).maybeSingle(),
    );
    return data?.display_name_ar ?? '';
  }

  /** The lesson's rule is the free trial (docs/08); a lesson without a rule is not. */
  private async isTrial(ruleId: string | null): Promise<boolean> {
    if (!ruleId) return false;
    const data = maybe(
      await this.db.from('schedule_rules').select('package').eq('id', ruleId).maybeSingle(),
    );
    return data?.package === 'trial';
  }

  private async guardian(id: string): Promise<{ id: string; phone: string } | null> {
    const data = maybe(
      await this.db.from('guardians').select('id, phone_e164').eq('id', id).maybeSingle(),
    );
    return data ? { id: data.id, phone: data.phone_e164 } : null;
  }
}
