import { Module } from '@nestjs/common';
import { PushedBeforeModule } from '@/modules/messaging/messaging-jobs/pushed-before';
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
  imports: [PushedBeforeModule],
  providers: [
    LessonAttendSettings,
    LessonAttendRepo,
    LessonAttendDue,
    LessonAttendService,
    LessonAttendJob,
  ],
})
export class LessonAttendModule {}
