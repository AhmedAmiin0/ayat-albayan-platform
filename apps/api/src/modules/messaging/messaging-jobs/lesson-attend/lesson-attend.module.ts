import { Module } from '@nestjs/common';
import { SameHourModule } from '@/modules/teaching/lesson-links';
import { LessonAttendDue } from './lesson-attend.due';
import { LessonAttendJob } from './lesson-attend.job';
import { LessonAttendRepo } from './lesson-attend.repo';
import { LessonAttendService } from './lesson-attend.service';
import { LessonAttendSettings } from './lesson-attend.settings';

/**
 * The attendance ask and short rings before a lesson (docs/76), one sweep a minute. PushService,
 * NotificationPolicy and SettingsService come from global modules.
 */
@Module({
  imports: [SameHourModule],
  providers: [
    LessonAttendSettings,
    LessonAttendRepo,
    LessonAttendDue,
    LessonAttendService,
    LessonAttendJob,
  ],
})
export class LessonAttendModule {}
