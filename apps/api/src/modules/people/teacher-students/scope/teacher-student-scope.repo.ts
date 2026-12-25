import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';

/** teacher_student_ids, the one definition of a teacher's students (service role). */
@Injectable()
export class TeacherStudentScopeRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async ids(teacherId: string): Promise<ReadonlySet<string>> {
    return new Set(rows(await this.db.rpc('teacher_student_ids', { p_teacher_id: teacherId })));
  }
}
