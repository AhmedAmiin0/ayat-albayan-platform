import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { SchedulingModule } from '@/modules/teaching/scheduling';
import { LessonStatusModule } from '@/modules/teaching/lessons/status';
import { LessonStoreModule } from '@/modules/teaching/lessons/store';
import { LessonRescheduleController } from './lesson-reschedule.controller';
import { OfficeMoveService } from './office-move.service';
import { RescheduleOneService } from './reschedule-one.service';
import { RescheduleRuleService } from './reschedule-rule.service';
import { RuleCancelController } from './rule-cancel.controller';
import { RulePlanner } from './rule-planner';
import { StandInModule } from './stand-in';
import { TeacherRescheduleController } from './teacher-reschedule.controller';
import { TeacherRescheduleService } from './teacher-reschedule.service';

@Module({
  imports: [
    ...[LessonStoreModule, LessonStatusModule, SchedulingModule, TeachersModule],
    StandInModule,
  ],
  controllers: [LessonRescheduleController, RuleCancelController, TeacherRescheduleController],
  providers: [
    ...[RescheduleOneService, RescheduleRuleService, RulePlanner, TeacherRescheduleService],
    OfficeMoveService,
  ],
  exports: [RescheduleOneService, TeacherRescheduleService],
})
export class LessonRescheduleModule {}
