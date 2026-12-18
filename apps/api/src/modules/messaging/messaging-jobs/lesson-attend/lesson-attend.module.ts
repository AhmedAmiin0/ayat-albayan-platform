import { Module } from '@nestjs/common';
import { LessonAttendJob } from './lesson-attend.job';
import { LessonAttendRepo } from './lesson-attend.repo';
import { LessonAttendService } from './lesson-attend.service';
import { LessonAttendSettings } from './lesson-attend.settings';

/**
 * The attendance ask and short rings before a lesson (docs/76), one sweep a minute. PushService,
 * NotificationPolicy and SettingsService come from global modules.
 */
@Module({
  providers: [LessonAttendSettings, LessonAttendRepo, LessonAttendService, LessonAttendJob],
})
export class LessonAttendModule {}
