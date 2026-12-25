import { Module } from '@nestjs/common';
import { FollowUpsModule } from '@/modules/messaging/follow-ups/follow-ups.module';
import { AppUpdateModule } from '@/modules/messaging/push';
import { PushReceiptsModule } from '@/modules/messaging/push/push-receipts.module';
import { RemindersModule } from '@/modules/messaging/reminders/reminders.module';
import { FamilyPushModule } from './family-push/family-push.module';
import { LessonAttendModule } from './lesson-attend';
import { CrmBroadcastsModule } from './broadcasts';
import { OptOutsModule } from './opt-outs';

/**
 * B3 (docs/12 §7): lesson reminders (24 h, same day, teacher), lead follow-ups and the Expo
 * receipts check. The jobs only queue; the WhatsApp sender owns the gate, expiry and retries.
 * The family app's pushes (docs/50 §5 item 6): lesson_starting and report_sent. The attendance
 * ask and rings before a lesson (docs/76). The update push when an app's lowest build is raised.
 * The marketing stop list every marketing sender asks. Campaigns (docs/77-crm-campaigns-plan).
 */
@Module({
  imports: [
    RemindersModule,
    FollowUpsModule,
    PushReceiptsModule,
    FamilyPushModule,
    LessonAttendModule,
    AppUpdateModule,
    OptOutsModule,
    CrmBroadcastsModule,
  ],
})
export class MessagingJobsModule {}
