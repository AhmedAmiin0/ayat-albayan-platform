import { Module } from '@nestjs/common';
import { ActivityModule } from './common/telemetry/activity/activity.module';
import { AuditModule } from './common/audit/audit.service';
import { AuthModule } from './common/auth/auth.module';
import { CacheModule } from './common/infra/cache/cache.module';
import { ClientUsageModule } from './common/telemetry/client-usage/client-usage.module';
import { ConfigStoreModule } from './common/configuration/config-store/config-store.module';
import { CustomConfigModule } from './common/configuration/custom-config/custom-config.module';
import { DbModule } from './common/db/db.module';
import { IntegrationConfigModule } from './common/configuration/integrations/integration-config.module';
import { LessonEventsModule } from './common/infra/events/lesson-events';
import { EventsModule } from '@/common/infra/domain-events';
import { PublicConfigModule } from './common/configuration/public-config/public-config.module';
import { PushModule } from './common/push/push.module';
import { SettingsModule } from './common/settings/settings.module';
import { StorageOpsModule } from '@/common/storage/probe';
import { AvatarsModule } from './common/storage/avatars/avatars.module';
import { BookingModule } from './modules/teaching/booking/booking.module';
import { CoursePauseModule } from './modules/teaching/course-pause';
import { CourseStopModule } from './modules/teaching/course-stop';
import { ScheduleNoticesModule } from './modules/teaching/schedule-notices';
import { DashboardModule } from './modules/reporting/dashboard/dashboard.module';
import { ExpensesModule } from './modules/finance/expenses/expenses.module';
import { ExportsModule } from './modules/reporting/exports/exports.module';
import { ClassroomModule } from './modules/teaching/classroom/classroom.module';
import { FeedbackModule } from './modules/teaching/feedback/feedback.module';
import { FxModule } from './modules/finance/fx/fx.module';
import { GuardiansModule } from './modules/people/guardians/guardians.module';
import { HealthModule } from './modules/platform/health';
import { ProcessRoleModule } from './modules/platform/process-role';
import { ShortLinksAdminModule } from './modules/platform/short-links-admin';
import { InboxModule } from './modules/messaging/inbox/inbox.module';
import { SavedRepliesModule } from './modules/messaging/saved-replies/saved-replies.module';
import { InvoicesModule } from './modules/finance/invoices/invoices.module';
import { JobApplicantsModule } from './modules/sales/job-applicants/job-applicants.module';
import { LeadsModule } from './modules/sales/leads/leads.module';
import { LessonRatingModule } from './modules/teaching/lesson-rating/lesson-rating.module';
import { LessonsModule } from './modules/teaching/lessons/lessons.module';
import { MeModule } from './modules/people/me/me.module';
import { PortalModule } from './modules/people/portal';
import { PresenceModule } from './modules/people/presence';
import { MessagingJobsModule } from './modules/messaging/messaging-jobs/messaging-jobs.module';
import { NotificationRulesModule } from './modules/messaging/notification-rules/rules.module';
import { PaymentsModule } from './modules/finance/payments/payments.module';
import { SalesMoneyModule } from './modules/sales/sales-money/sales-money.module';
import { AssistantPayModule } from './modules/finance/assistant-pay/assistant-pay.module';
import { PayoutsModule } from './modules/finance/payouts/payouts.module';
import { StripeTestModule } from './modules/finance/stripe';
import { TeacherEarningsModule } from './modules/finance/teacher-earnings/earnings.module';
import { PricingModule } from './modules/finance/pricing/pricing.module';
import { ReceivablesModule } from './modules/finance/receivables/receivables.module';
import { DriveBackupModule } from '@/modules/platform/drive-backup';
import { ReportPdfModule } from './modules/reporting/report-pdf/report-pdf.module';
import { ReportsModule } from './modules/reporting/reports/reports.module';
import { RolesModule } from './modules/people/roles/roles.module';
import { SalesModule } from './modules/sales/sales/sales.module';
import { SalesRegistrationModule } from './modules/sales/sales-registration/sales-registration.module';
import { SalesStudentsModule } from './modules/sales/sales-students';
import { PipelineModule } from './modules/sales/pipeline';
import { PeopleEditModule } from './modules/people/people-edit';
import { SignInModule } from './modules/people/sign-in';
import { SchedulingModule } from './modules/teaching/scheduling/scheduling.module';
import { StudentChannelsModule } from './modules/teaching/student-channels';
import { StudentRecordingsModule } from './modules/teaching/student-recordings/student-recordings.module';
import { StudentsModule } from './modules/people/students/students.module';
import { SubscriptionsModule } from './modules/finance/subscriptions/subscriptions.module';
import { TeacherStudentsModule } from './modules/people/teacher-students/teacher-students.module';
import { TeachersModule } from './modules/people/teachers/teachers.module';
import { UsersModule } from './modules/people/users/users.module';
import { TranslationsModule } from './modules/platform/translations/translations.module';
import { WebhookModule } from './modules/messaging/webhook/webhook.module';
import { CrmContactsModule, CrmInboxModule, OwnNumbersModule } from './modules/messaging/numbers';
import { WhatsappModule } from './modules/messaging/whatsapp/whatsapp.module';
import { ScriptRelayModule } from './modules/messaging/whatsapp';
@Module({
  imports: [
    DbModule,
    CacheModule,
    ProcessRoleModule,
    IntegrationConfigModule,
    ...[AuditModule, AuthModule],
    ClientUsageModule,
    ActivityModule,
    ConfigStoreModule,
    SettingsModule,
    CustomConfigModule,
    PublicConfigModule,
    TranslationsModule,
    StorageOpsModule,
    AvatarsModule,
    LessonEventsModule,
    EventsModule,
    PushModule,
    GuardiansModule,
    StudentsModule,
    PeopleEditModule,
    TeachersModule,
    TeacherStudentsModule,
    ...[LeadsModule, PipelineModule],
    SalesModule,
    SalesRegistrationModule,
    JobApplicantsModule,
    MeModule,
    PortalModule,
    PresenceModule,
    FxModule,
    PricingModule,
    SchedulingModule,
    BookingModule,
    InvoicesModule,
    ReceivablesModule,
    LessonsModule,
    CoursePauseModule,
    CourseStopModule,
    ScheduleNoticesModule,
    ReportsModule,
    RolesModule,
    UsersModule,
    SignInModule,
    ReportPdfModule,
    DriveBackupModule, // imports GoogleSyncModule (docs/24) and reuses its connection
    SubscriptionsModule,
    PaymentsModule,
    SalesMoneyModule,
    SalesStudentsModule,
    PayoutsModule,
    AssistantPayModule,
    StripeTestModule.register(), // empty without FEATURE_STRIPE, test or live (docs/30)
    TeacherEarningsModule,
    ExpensesModule,
    DashboardModule,
    ExportsModule,
    WhatsappModule,
    OwnNumbersModule,
    NotificationRulesModule,
    ...[InboxModule, CrmInboxModule, CrmContactsModule],
    SavedRepliesModule,
    FeedbackModule,
    LessonRatingModule,
    ClassroomModule,
    StudentRecordingsModule,
    StudentChannelsModule,
    MessagingJobsModule,
    WebhookModule,
    ScriptRelayModule,
    ShortLinksAdminModule,
    HealthModule,
  ],
})
export class AppModule {}
