import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { TeacherStudentScope } from '@/modules/people/teacher-students';
import { StudentAttendanceRepo } from '@/modules/sales/sales-students/attendance/student-attendance.repo';
import type { TaughtQuery } from '@/modules/sales/sales-students/attendance/student-attendance.rows';

/** The same reads; a student she taught opens only while the student is hers (docs/81 §5.10). */
@Injectable()
export class ScopedAttendanceRepo extends StudentAttendanceRepo {
  constructor(
    @Inject(DB) db: Db,
    private readonly scope: TeacherStudentScope,
  ) {
    super(db);
  }

  override async taughtBy(q: TaughtQuery): Promise<boolean> {
    if (!(await super.taughtBy(q))) return false;
    const theirs = await this.scope.among(q.teacherId, [q.studentId]);
    return theirs.includes(q.studentId);
  }
}
