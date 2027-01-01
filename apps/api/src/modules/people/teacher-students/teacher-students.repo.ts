import type { Program, StudentStatus } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { onPackage, PACKAGE_RULE } from '@/common/db/on-package';

/** The only student columns a teacher gets: no phone, guardian or money (R-TCH-03). */
export type TeacherStudentRow = {
  id: string;
  code: string | null;
  name: string;
  status: StudentStatus;
  program: Program;
  level: string | null;
  age: number | null;
};
export type TeacherLessonRow = {
  starts_at: string;
  status: string;
  lesson_students: { student_id: string }[];
};

const LESSON_SELECT =
  `starts_at, status, lesson_students(student_id), ${PACKAGE_RULE}` as const;
const COLUMNS = 'id, code, name, status, program, level, age' as const;

/** GET /teachers/me/students reads. Service role: the service scopes by teachers.id (rule 9). */
@Injectable()
export class TeacherStudentsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Students whose teacher_id is mine and whose status is one of `statuses`. */
  async assigned(input: {
    teacherId: string;
    statuses: readonly StudentStatus[];
  }): Promise<TeacherStudentRow[]> {
    const data = rows(
      await this.db
        .from('students')
        .select(COLUMNS)
        .eq('teacher_id', input.teacherId)
        .in('status', [...input.statuses]),
    );
    return data;
  }

  /** My private lessons (any status) starting at or after `since`, with their student ids. */
  async lessons(input: { teacherId: string; since: string }): Promise<TeacherLessonRow[]> {
    const data = rows(
      await onPackage(this.db.from('lessons').select(LESSON_SELECT))
        .eq('teacher_id', input.teacherId)
        .gte('starts_at', input.since)
        .order('starts_at'),
    );
    return data;
  }

  /** Students by id, filtered to `statuses` (so paused / churned never come back). */
  async byIds(input: {
    ids: readonly string[];
    statuses: readonly StudentStatus[];
  }): Promise<TeacherStudentRow[]> {
    if (input.ids.length === 0) return [];
    const data = rows(
      await this.db
        .from('students')
        .select(COLUMNS)
        .in('id', [...input.ids])
        .in('status', [...input.statuses]),
    );
    return data;
  }
}
