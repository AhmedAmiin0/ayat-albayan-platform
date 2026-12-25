import { Module } from '@nestjs/common';
import { TeacherStudentScopeModule } from '@/modules/people/teacher-students/scope';
import { TeachersModule } from '@/modules/people/teachers/teachers.module';
import { ScopedTeacherStudentsRepo } from './scoped-teacher-students.repo';
import { TeacherStudentsController } from './teacher-students.controller';
import { TeacherStudentsRepo } from './teacher-students.repo';
import { TeacherStudentsService } from './teacher-students.service';

/** R-TCH-03. */
@Module({
  imports: [TeachersModule, TeacherStudentScopeModule],
  controllers: [TeacherStudentsController],
  providers: [
    { provide: TeacherStudentsRepo, useClass: ScopedTeacherStudentsRepo },
    TeacherStudentsService,
  ],
})
export class TeacherStudentsModule {}
