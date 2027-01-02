import { Module } from '@nestjs/common';
import { HrGateModule } from '@/modules/platform/hr-gate';
import { TeacherStudentScope } from './teacher-student-scope';
import { TeacherStudentScopeRepo } from './teacher-student-scope.repo';

@Module({
  imports: [HrGateModule],
  providers: [TeacherStudentScope, TeacherStudentScopeRepo],
  exports: [TeacherStudentScope],
})
export class TeacherStudentScopeModule {}
