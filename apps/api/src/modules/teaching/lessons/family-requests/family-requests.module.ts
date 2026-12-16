import { Module } from '@nestjs/common';
import { LessonProposalsModule } from '@/modules/teaching/lessons/proposals';
import { LessonStoreModule } from '@/modules/teaching/lessons/store';
import { TeacherMeModule } from '@/modules/teaching/lessons/teacher-me';
import { SchedulingModule } from '@/modules/teaching/scheduling';
import { FamilyRequestAccess } from './family-request.access';
import { FamilyRequestService } from './family-request.service';
import { FamilyRequestsController } from './family-requests.controller';
import { TeacherAnswerService } from './teacher-answer.service';
import { TeacherRequestsController } from './teacher-requests.controller';

@Module({
  imports: [LessonStoreModule, LessonProposalsModule, TeacherMeModule, SchedulingModule],
  controllers: [FamilyRequestsController, TeacherRequestsController],
  providers: [FamilyRequestAccess, FamilyRequestService, TeacherAnswerService],
  exports: [FamilyRequestService],
})
export class FamilyRequestsModule {}
