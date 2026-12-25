import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { TeacherStudentScope } from '@/modules/people/teacher-students/scope';
import { studentIdsOf } from './teacher-students.mapper';
import { type TeacherLessonRow, TeacherStudentsRepo } from './teacher-students.repo';

/** The teacher's lessons, naming only the students who are the teacher's now (docs/81 §5.10). */
@Injectable()
export class ScopedTeacherStudentsRepo extends TeacherStudentsRepo {
  constructor(
    @Inject(DB) db: Db,
    private readonly scope: TeacherStudentScope,
  ) {
    super(db);
  }

  override async lessons(input: { teacherId: string; since: string }): Promise<TeacherLessonRow[]> {
    const lessons = await super.lessons(input);
    const theirs = new Set(await this.scope.among(input.teacherId, [...studentIdsOf(lessons)]));
    const named = (row: { student_id: string }) => theirs.has(row.student_id);
    return lessons.map((l) => ({ ...l, lesson_students: l.lesson_students.filter(named) }));
  }
}
