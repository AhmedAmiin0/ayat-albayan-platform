import type { TeachersFor } from '@ab/schedule';
import type { SalesTeacherOption } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { badRequest } from '@/common/http/errors';
import { maybe, pgError, rows } from '@/common/db/errors';
import { TeacherFit } from '@/modules/people/teachers';

interface TeacherPick {
  studentId: string;
  teacherId: string;
}

/** docs/31 §2, docs/16 row 16: migration 972; the caller checked the student is hers. */
@Injectable()
export class SalesTeacherAssign {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly fit: TeacherFit,
  ) {}

  /** The active teachers; for one student those who may teach them (R-OPEN). */
  async options(student: TeachersFor = {}): Promise<SalesTeacherOption[]> {
    const active = this.db.from('teachers').select('id, display_name_ar, gender').eq('status', 'active');
    const data = rows(await active.order('display_name_ar'));
    const teachers = data.map((t) => ({ id: t.id, name: t.display_name_ar, gender: t.gender }));
    return this.fit.choices(teachers, student);
  }

  /**
   * 400 teacher_not_found, 409 gender_rule BEFORE the package is made: a teacher gone inactive after
   * the cached list would else leave a saved package and a retry with another pick (a new
   * clientRequestId) a second one.
   */
  async ensure(pick: TeacherPick): Promise<void> {
    const { teacherId } = pick;
    const data = maybe(await this.db.from('teachers').select('id').eq('id', teacherId).eq('status', 'active').maybeSingle());
    if (!data) throw badRequest('teacher_not_found');
    await this.assertFits(pick);
  }

  /** 409 gender_rule alone: a link that is made already does not ask whether he is still active. */
  assertFits({ studentId, teacherId }: TeacherPick): Promise<void> {
    return this.fit.assertPair({ teacherId, studentIds: [studentId] });
  }

  /** 400 teacher_not_found for an unknown or inactive teacher; true when the teacher changed. */
  async assign(input: TeacherPick & { actorId: string }): Promise<boolean> {
    const args = { p_student: input.studentId, p_teacher: input.teacherId, p_actor: input.actorId };
    const { data, error } = await this.db.rpc('assign_student_teacher', args);
    if (error?.message.includes('teacher_not_found')) throw badRequest('teacher_not_found');
    if (error) throw pgError(error);
    return data;
  }
}
