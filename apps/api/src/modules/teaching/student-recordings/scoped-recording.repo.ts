import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { TeacherStudentScope } from '@/modules/people/teacher-students';
import { StudentRecordingRepo } from './student-recordings.repo';

/** The same reads; a lesson opens recordings only while the student is theirs (docs/81 §5.10). */
@Injectable()
export class ScopedRecordingRepo extends StudentRecordingRepo {
  constructor(
    @Inject(DB) db: Db,
    private readonly scope: TeacherStudentScope,
  ) {
    super(db);
  }

  override async taughtBy(q: { teacherId: string; studentId: string }): Promise<boolean> {
    if (!(await super.taughtBy(q))) return false;
    const theirs = await this.scope.among(q.teacherId, [q.studentId]);
    return theirs.includes(q.studentId);
  }
}
