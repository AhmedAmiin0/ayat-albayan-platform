import type { Gender } from '@ab/catalog';
import { OCCUPYING_LESSON_STATUSES } from '@ab/schedule';
import { readSettings } from '@ab/settings';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigStore } from '@/common/configuration/config-store/store/config-store.service';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { MenByStudent, StudentFile } from './teacher-fit.types';

const occupying = [...OCCUPYING_LESSON_STATUSES];
/** The ids go into the address of the next query, which holds no more than this. */
const MOST_GIRLS = 400;
const stillRuns = (now: Date) => `ends_on.is.null,ends_on.gte.${now.toISOString().slice(0, 10)}`;

/** What the rule for girls' teachers asks: who teaches whom today. */
@Injectable()
export class TeacherFitRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly store: ConfigStore,
  ) {}

  /** Never from the cache: an old copy could let a pair through that was just forbidden. */
  async ruleOn(): Promise<boolean> {
    const stored = await this.store.fresh();
    return readSettings(stored.rows).gender_rule;
  }

  async teacherGender(id: string): Promise<Gender | null> {
    const teacher = maybe(
      await this.db.from('teachers').select('gender').eq('id', id).maybeSingle(),
    );
    return teacher?.gender ?? null;
  }

  async students(ids: readonly string[]): Promise<StudentFile[]> {
    if (ids.length === 0) return [];
    return rows(await this.db.from('students').select('id, gender, teacher_id').in('id', ids));
  }

  /** The men who teach these students in a running rule or in a lesson ahead. */
  async plannedMen(studentIds: readonly string[]): Promise<MenByStudent> {
    if (studentIds.length === 0) return new Map();
    const now = new Date();
    const [byRule, byLesson] = await Promise.all([
      this.db
        .from('schedule_rule_students')
        .select('student_id, by:schedule_rules!inner(teacher_id, teacher:teachers!inner(id))')
        .in('student_id', studentIds)
        .eq('by.teacher.gender', 'male')
        .neq('by.status', 'ended')
        .or(stillRuns(now), { referencedTable: 'by' }),
      this.db
        .from('lesson_students')
        .select('student_id, by:lessons!inner(teacher_id, teacher:teachers!inner(id))')
        .in('student_id', studentIds)
        .eq('by.teacher.gender', 'male')
        .in('by.status', occupying)
        .gt('by.ends_at', now.toISOString()),
    ]);
    const links = [...rows(byRule), ...rows(byLesson)];
    const menOf = (id: string) =>
      links.filter((l) => l.student_id === id).map((l) => l.by.teacher_id);
    return new Map(studentIds.map((id) => [id, [...new Set(menOf(id))]]));
  }

  async teachesGirl(teacherId: string): Promise<boolean> {
    const now = new Date();
    const [byFile, byRule, byLesson] = await Promise.all([
      this.db
        .from('students')
        .select('id')
        .eq('teacher_id', teacherId)
        .eq('gender', 'female')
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
        .in('by.status', occupying)
        .gt('by.ends_at', now.toISOString())
        .limit(1),
    ]);
    return [rows(byFile), rows(byRule), rows(byLesson)].some((found) => found.length > 0);
  }

  /** Girls whose teacher in the file, in a rule or in a lesson ahead is a man. */
  async girlsTaughtByMen(): Promise<string[]> {
    const now = new Date();
    const girls = () => this.db.from('students');
    const [byFile, byRule, byLesson] = await Promise.all([
      girls()
        .select('id, teacher:teachers!inner(id)')
        .eq('gender', 'female')
        .eq('teacher.gender', 'male')
        .limit(MOST_GIRLS),
      girls()
        .select(
          'id, links:schedule_rule_students!inner(by:schedule_rules!inner(teacher:teachers!inner(id)))',
        )
        .eq('gender', 'female')
        .eq('links.by.teacher.gender', 'male')
        .neq('links.by.status', 'ended')
        .or(stillRuns(now), { referencedTable: 'links.by' })
        .limit(MOST_GIRLS),
      girls()
        .select('id, links:lesson_students!inner(by:lessons!inner(teacher:teachers!inner(id)))')
        .eq('gender', 'female')
        .eq('links.by.teacher.gender', 'male')
        .in('links.by.status', occupying)
        .gt('links.by.ends_at', now.toISOString())
        .limit(MOST_GIRLS),
    ]);
    const ids = [rows(byFile), rows(byRule), rows(byLesson)].flat().map((s) => s.id);
    return [...new Set(ids)].slice(0, MOST_GIRLS);
  }
}
