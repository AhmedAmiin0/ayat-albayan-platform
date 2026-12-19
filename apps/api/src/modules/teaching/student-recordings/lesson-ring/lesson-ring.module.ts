import { Module } from '@nestjs/common';
import { PortalModule } from '@/modules/people/portal';
import { TeachersModule } from '@/modules/people/teachers';
import { LessonRingAccess } from './lesson-ring.access';
import { LessonRingController } from './lesson-ring.controller';
import { LessonRingRepo } from './lesson-ring.repo';
import { LessonRingService } from './lesson-ring.service';
import { LessonRingSettings } from './lesson-ring.settings';

/** lesson_rings (migration 20261224000210): the ring from inside the lesson, docs/76 §9. */
@Module({
  imports: [TeachersModule, PortalModule],
  controllers: [LessonRingController],
  providers: [LessonRingRepo, LessonRingAccess, LessonRingSettings, LessonRingService],
})
export class LessonRingModule {}
