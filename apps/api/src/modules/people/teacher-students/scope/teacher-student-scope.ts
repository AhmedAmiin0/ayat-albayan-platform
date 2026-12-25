import { Injectable } from '@nestjs/common';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { TeacherStudentScopeRepo } from './teacher-student-scope.repo';

/**
 * Whose student somebody is, for the reads that work it out from lessons themselves (docs/81
 * §5.10). While the leave lessons part is on it takes away the ones teacher_student_ids does not
 * name, such as a stand-in's student four days later; it never adds one.
 */
@Injectable()
export class TeacherStudentScope {
  constructor(
    private readonly gate: HrPartGate,
    private readonly students: TeacherStudentScopeRepo,
  ) {}

  async among(teacherId: string, studentIds: readonly string[]): Promise<readonly string[]> {
    if (studentIds.length === 0 || !(await this.gate.on('leave_lessons'))) return studentIds;
    const theirs = await this.students.ids(teacherId);
    return studentIds.filter((id) => theirs.has(id));
  }
}
