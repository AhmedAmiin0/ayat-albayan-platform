import { Module } from '@nestjs/common';
import { PortalModule } from '@/modules/people/portal';
import { TeachersModule } from '@/modules/people/teachers';
import { EventsModule } from '@/common/infra/domain-events';
import { ChannelCardsModule } from '@/modules/teaching/student-channels';
import { LessonResourceListener } from './lesson-resource.listener';
import { LessonResourceSignerModule } from './lesson-resource-signer';
import { LessonResourcesAccess } from './lesson-resources.access';
import { LessonResourcesController } from './lesson-resources.controller';
import { LessonResourceReads } from './lesson-resources.reads';
import { LessonResourcesRepo } from './lesson-resources.repo';
import { LessonResourcesService } from './lesson-resources.service';

/** lesson_resources and the lesson-resources bucket (migration 20261218000300). */
@Module({
  imports: [
    TeachersModule,
    PortalModule,
    ChannelCardsModule,
    EventsModule,
    LessonResourceSignerModule,
  ],
  controllers: [LessonResourcesController],
  providers: [
    LessonResourcesRepo,
    LessonResourcesAccess,
    LessonResourceReads,
    LessonResourcesService,
    LessonResourceListener,
  ],
})
export class LessonResourcesModule {}
