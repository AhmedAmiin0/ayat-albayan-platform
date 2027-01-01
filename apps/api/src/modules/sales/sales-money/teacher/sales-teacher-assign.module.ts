import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { SalesTeacherAssign } from './sales-teacher-assign';

/** Teacher choice of the subscribe step: the bank path and the Stripe payment link. */
@Module({
  imports: [TeachersModule],
  providers: [SalesTeacherAssign],
  exports: [SalesTeacherAssign],
})
export class SalesTeacherAssignModule {}
