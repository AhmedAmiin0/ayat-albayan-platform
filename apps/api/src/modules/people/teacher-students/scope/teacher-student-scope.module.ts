import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/people/staff';
import { TeacherStudentScope } from './teacher-student-scope';
import { TeacherStudentScopeRepo } from './teacher-student-scope.repo';

@Module({
  imports: [HrGateModule],
  providers: [TeacherStudentScope, TeacherStudentScopeRepo],
  exports: [TeacherStudentScope],
})
export class TeacherStudentScopeModule {}
