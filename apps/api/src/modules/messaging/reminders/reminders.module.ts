import { Module } from '@nestjs/common';
import { LessonLinksModule, SameHourModule } from '@/modules/teaching/lesson-links';
import { RemindersJob } from './reminders.job';
import { RemindersRepo } from './reminders.repo';
import { RemindersSettings } from './reminders.settings';
import { ReminderTeacherLinks } from './reminders.teacher-links';
import { ToldBefore, ToldBeforeRepo } from './told';

/**
 * R-MSG-02 lesson reminders + the R-MOB-01 lesson_needs_confirmation push (docs/12 §7).
 * DB, PushService and NotificationPolicy are global; RemindersSettings reads the global settings
 * store. Register in app.module.ts.
 */
@Module({
  imports: [LessonLinksModule, SameHourModule],
  providers: [
    RemindersRepo,
    RemindersSettings,
    ReminderTeacherLinks,
    RemindersJob,
    ToldBefore,
    ToldBeforeRepo,
  ],
  exports: [RemindersJob],
})
export class RemindersModule {}
