import type { Gender } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { readChunked, readChunkedAll } from '@/common/db/read-all';
import { AHEAD, stillRuns } from './still-ahead';
import type { ListFor, MenByStudent, StudentFile } from './teacher-fit.types';

interface Asked {
  studentIds: readonly string[];
  /** Only these men; absent: every man. */
  men: readonly string[] | undefined;
  now: Date;
}

/** A plan names its teacher in the saved booking request. */
const planSchema = z.object({ request: z.object({ teacherId: z.uuid() }) });

/** What the rule for girls' teachers asks: who teaches whom today. */
@Injectable()
export class TeacherFitRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** A teacher who is gone is not in the answer. */
  async genders(ids: readonly string[]): Promise<ReadonlyMap<string, Gender>> {
    if (ids.length === 0) return new Map();
    const teachers = rows(await this.db.from('teachers').select('id, gender').in('id', ids));
    return new Map(teachers.map(({ id, gender }) => [id, gender]));
  }

  students(ids: readonly string[]): Promise<StudentFile[]> {
    return readChunked(ids, (chunk) =>
      this.db.from('students').select('id, gender, teacher_id').in('id', chunk),
    );
  }

  /** The men who teach these students in a running rule or in a lesson ahead. */
  async plannedMen(studentIds: readonly string[], men?: readonly string[]): Promise<MenByStudent> {
    const asked = { studentIds, men, now: new Date() };
    const links = (await Promise.all([this.ruleLinks(asked), this.lessonLinks(asked)])).flat();
    const menOf = (id: string) =>
      links.filter((l) => l.student_id === id).map((l) => l.by.teacher_id);
    return new Map(studentIds.map((id) => [id, [...new Set(menOf(id))]]));
  }

  /** The teachers of the plans this student paid for that have no course yet, for a booking. */
  async paidPlanTeachers({ studentId, isToBook }: ListFor): Promise<string[]> {
    if (!studentId || !isToBook) return [];
    const paid = rows(
      await this.db
        .from('subscriptions')
        .select('draft:subscription_course_drafts!inner(request), rules:schedule_rules(id)')
        .eq('student_id', studentId)
        .eq('status', 'active')
        .is('rules', null),
    );
    const plans = paid.map(({ draft }) => planSchema.safeParse(draft).data);
    return plans.flatMap((plan) => plan?.request.teacherId ?? []);
  }

  /** A girl who left keeps her teacher in the file, and he teaches her no more. */
  async teachesGirl(teacherId: string): Promise<boolean> {
    const now = new Date();
    const [byFile, byRule, byLesson] = await Promise.all([
      this.db
        .from('students')
        .select('id')
        .eq('teacher_id', teacherId)
        .eq('gender', 'female')
        .neq('status', 'churned')
        .limit(1),
      this.db
        .from('schedule_rule_students')
        .select('student_id, by:schedule_rules!inner(id), student:students!inner(id)')
        .eq('student.gender', 'female')
        .eq('by.teacher_id', teacherId)
        .neq('by.status', 'ended')
        .or(stillRuns(now), { referencedTable: 'by' })
        .limit(1),
      this.db
        .from('lesson_students')
        .select('student_id, by:lessons!inner(id), student:students!inner(id)')
        .eq('student.gender', 'female')
        .eq('by.teacher_id', teacherId)
        .in('by.status', AHEAD)
        .gt('by.ends_at', now.toISOString())
        .limit(1),
    ]);
    return [rows(byFile), rows(byRule), rows(byLesson)].some((found) => found.length > 0);
  }

  private ruleLinks({ studentIds, men, now }: Asked) {
    return readChunkedAll(studentIds, (chunk, from, to) => {
      const links = this.db
        .from('schedule_rule_students')
        .select('student_id, by:schedule_rules!inner(teacher_id, teacher:teachers!inner(id))')
        .in('student_id', chunk)
        .eq('by.teacher.gender', 'male')
        .neq('by.status', 'ended')
        .or(stillRuns(now), { referencedTable: 'by' });
      const theirs = men ? links.in('by.teacher_id', men) : links;
      return theirs.order('student_id').order('rule_id').range(from, to);
    });
  }

  /** A student has one row for each lesson ahead, so a group may pass one answer. */
  private lessonLinks({ studentIds, men, now }: Asked) {
    return readChunkedAll(studentIds, (chunk, from, to) => {
      const links = this.db
        .from('lesson_students')
        .select('student_id, by:lessons!inner(teacher_id, teacher:teachers!inner(id))')
        .in('student_id', chunk)
        .eq('by.teacher.gender', 'male')
        .in('by.status', AHEAD)
        .gt('by.ends_at', now.toISOString());
      const theirs = men ? links.in('by.teacher_id', men) : links;
      return theirs.order('student_id').order('lesson_id').range(from, to);
    });
  }
}
