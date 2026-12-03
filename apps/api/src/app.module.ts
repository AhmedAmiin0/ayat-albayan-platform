import { Module } from '@nestjs/common';
import { ActivityModule } from './common/telemetry/activity/activity.module';
import { AuditModule } from './common/audit/audit.module';
import { AuthModule } from './common/auth/auth.module';
import { CacheModule } from './common/infra/cache/cache.module';
import { ClientUsageModule } from './common/telemetry/client-usage/client-usage.module';
import { ConfigStoreModule } from './common/configuration/config-store/config-store.module';
import { CustomConfigModule } from './common/configuration/custom-config/custom-config.module';
import { DbModule } from './common/db/db.module';
import { IntegrationConfigModule } from './common/configuration/integrations/integration-config.module';
import { LessonEventsModule } from './common/infra/events/lesson-events.module';
import { EventsModule } from '@/common/infra/domain-events';
import { PublicConfigModule } from './common/configuration/public-config/public-config.module';
import { PushModule } from './common/push/push.module';
import { SettingsModule } from './common/settings/settings.module';
import { StorageOpsModule } from '@/common/storage/probe';
import { AvatarsModule } from './common/storage/avatars/avatars.module';
import { BookingModule } from '@/modules/teaching/booking';
import { CoursePauseModule } from './modules/teaching/course-pause';
import { CourseStopModule } from './modules/teaching/course-stop';
import { ScheduleNoticesModule } from './modules/teaching/schedule-notices';
import { DashboardModule } from '@/modules/reporting/dashboard';
import { ExpensesModule } from '@/modules/finance/expenses';
import { ExportsModule } from '@/modules/reporting/exports';
import { ClassroomModule } from '@/modules/teaching/classroom';
import { FeedbackModule } from '@/modules/teaching/feedback';
import { FxModule } from '@/modules/finance/fx';
import { GuardiansModule } from '@/modules/people/guardians';
import { HealthModule } from './modules/platform/health';
import { ProcessRoleModule } from './modules/platform/process-role';
import { ShortLinksAdminModule } from './modules/platform/short-links-admin';
import { InboxModule } from '@/modules/messaging/inbox';
import { SavedRepliesModule } from '@/modules/messaging/saved-replies';
import { InvoicesModule } from '@/modules/finance/invoices';
import { JobApplicantsModule } from '@/modules/sales/job-applicants';
import { LeadsModule } from '@/modules/sales/leads';
import { LessonRatingModule } from '@/modules/teaching/lesson-rating';
import { LessonsModule } from '@/modules/teaching/lessons';
import { MeModule } from '@/modules/people/me';
import { PortalModule } from './modules/people/portal';
import { PresenceModule } from './modules/people/presence';
import { MessagingJobsModule } from '@/modules/messaging/messaging-jobs';
import { NotificationRulesModule } from '@/modules/messaging/notification-rules';
import { PaymentsModule } from '@/modules/finance/payments';
import { SalesMoneyModule } from '@/modules/sales/sales-money';
import { AssistantPayModule } from '@/modules/finance/assistant-pay';
import { PayoutsModule } from '@/modules/finance/payouts';
import { StripeTestModule } from './modules/finance/stripe';
import { TeacherEarningsModule } from '@/modules/finance/teacher-earnings';
import { PricingModule } from '@/modules/finance/pricing';
import { ReceivablesModule } from '@/modules/finance/receivables';
import { DriveBackupModule } from '@/modules/platform/drive-backup';
import { ReportPdfModule } from '@/modules/reporting/report-pdf';
import { ReportsModule } from '@/modules/reporting/reports';
import { RolesModule } from '@/modules/people/roles';
import { SalesModule } from '@/modules/sales/sales';
import { SalesRegistrationModule } from '@/modules/sales/sales-registration';
import { SalesStudentsModule } from './modules/sales/sales-students';
import { PeopleEditModule } from './modules/people/people-edit';
import { SignInModule } from './modules/people/sign-in';
import { SchedulingModule } from '@/modules/teaching/scheduling';
import { StudentChannelsModule } from './modules/teaching/student-channels';
import { StudentRecordingsModule } from '@/modules/teaching/student-recordings';
import { StudentsModule } from '@/modules/people/students';
import { SubscriptionsModule } from '@/modules/finance/subscriptions';
import { TeacherStudentsModule } from '@/modules/people/teacher-students';
import { TeachersModule } from '@/modules/people/teachers';
import { UsersModule } from '@/modules/people/users';
import { TranslationsModule } from '@/modules/platform/translations';
import { WebhookModule } from '@/modules/messaging/webhook';
import { OwnNumbersModule } from './modules/messaging/numbers';
import { WhatsappModule } from '@/modules/messaging/whatsapp';
import { ScriptRelayModule } from './modules/messaging/whatsapp';
@Module({
  imports: [
    DbModule,
    CacheModule,
    ProcessRoleModule,
    IntegrationConfigModule,
    AuditModule,
    AuthModule,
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
    LeadsModule,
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
    InboxModule,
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
