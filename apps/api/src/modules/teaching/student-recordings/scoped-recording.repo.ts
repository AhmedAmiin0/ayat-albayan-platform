import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { onPackage, PACKAGE_RULE } from '@/common/db/on-package';
import { TeacherStudentScope } from '@/modules/people/teacher-students';
import { StudentRecordingRepo } from './student-recordings.repo';

interface Taught {
  teacherId: string;
  studentId: string;
}

/**
 * The same reads; a stand-in's lesson opens recordings only while the student is theirs, one of the
 * teacher's own as it always did (docs/83-hr.md §5.10).
 */
@Injectable()
export class ScopedRecordingRepo extends StudentRecordingRepo {
  constructor(
    @Inject(DB) private readonly lessons: Db,
    private readonly scope: TeacherStudentScope,
  ) {
    super(lessons);
  }

  override async taughtBy(q: Taught): Promise<boolean> {
    if (await this.taughtOwn(q)) return true;
    if (!(await super.taughtBy(q))) return false;
    const theirs = await this.scope.among(q.teacherId, [q.studentId]);
    return theirs.includes(q.studentId);
  }

  /** A private lesson they held as its regular teacher, however long ago. */
  private async taughtOwn(q: Taught): Promise<boolean> {
    const select = `lesson_id, lessons!inner(teacher_id, stand_in_for, ${PACKAGE_RULE})` as const;
    const own = this.lessons.from('lesson_students').select(select);
    const found = await onPackage(own, 'lessons')
      .eq('student_id', q.studentId)
      .eq('lessons.teacher_id', q.teacherId)
      .is('lessons.stand_in_for', null)
      .limit(1);
    return rows(found).length > 0;
  }
}
