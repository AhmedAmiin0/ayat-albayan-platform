// HTTP test harness for the money controllers (test-only, excluded from the build). Real
// controllers, guards and services; every DB / storage / pricing facing class is a mock.
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import type { DynamicModule, Type } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { ResponseCheckInterceptor } from '@/common/http/returns';
import { AuditService } from '@/common/audit/audit.service';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import type { PermissionResolver } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { SettingsService } from '@/common/settings/settings.service';
import { StorageService } from '@/common/storage/storage.service';
import { ExpensesRepo } from '@/modules/finance/expenses/expenses.repo';
import { FxService } from '@/modules/finance/fx/fx.service';
import { InvoicesRepo } from '@/modules/finance/invoices/invoices.repo';
import { PaymentAttachmentsRepo } from '@/modules/finance/payments/attachments/payment-attachments.repo';
import { PaymentsRepo } from '@/modules/finance/payments/payments.repo';
import { PaymentReceivedRepo } from '@/modules/finance/payments/received/payment-received.repo';
import { PayoutsRepo } from '@/modules/finance/payouts/payouts.repo';
import { CorrectionsRepo } from '@/modules/finance/teacher-earnings/summary/corrections.repo';
import { EarningsRepo } from '@/modules/finance/teacher-earnings/earnings.repo';
import { PricingService } from '@/modules/finance/pricing/pricing.service';
import { PriceTables } from '@/modules/finance/price-lists';
import { SalesRepo } from '@/modules/sales/sales/shared';
import { SalesFamilyRepo } from '@/modules/sales/sales-money/shared/sales-family.repo';
import { InboundMedia } from '@/modules/messaging/whatsapp/messages/inbound-media/inbound-media.service';
import { InboundMediaRepo } from '@/modules/messaging/whatsapp/messages/inbound-media/inbound-media.repo';
import { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import { AdminTasksRepo } from '@/modules/finance/subscriptions/alerts/admin-tasks.repo';
import { SubscriptionCancelRepo } from '@/modules/finance/subscriptions/cancel/subscription-cancel.repo';
import { AlertsRepo } from '@/modules/finance/subscriptions/alerts/alerts.repo';
import { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import { CommissionBell } from '@/modules/finance/subscriptions/money/commission-bell';
import { CourseDueRepo } from '@/modules/finance/subscriptions/course-due/course-due.repo';
import { CourseDraftRepo } from '@/modules/teaching/booking/sales/course-draft/course-draft.repo';
import { LeadConversion } from '@/modules/finance/subscriptions/student-lifecycle/lead-conversion';
import { StudentAccess } from '@/modules/finance/subscriptions/student-lifecycle/student-access';
import { StudentActivation } from '@/modules/finance/subscriptions/student-lifecycle/student-activation';
import { StudentStatusRepo } from '@/modules/finance/subscriptions/student-lifecycle/student-status.repo';
import { StudentTrialRepo } from '@/modules/finance/subscriptions/trial/student-trial.repo';
import { SubscriptionsRepo } from '@/modules/finance/subscriptions/shared/subscriptions.repo';
import { moneyRoot } from './money-root';
import { mocks } from './test-app.fakes';

export { ENFORCED_SETTINGS, resetMocks, type Mocks } from './test-app.fakes';

export const ADMIN: AuthUser = { id: 'a0000000-0000-4000-8000-000000000001', email: null, role: 'admin' };
export const TEACHER: AuthUser = { id: 'p0000000-0000-4000-8000-000000000002', email: null, role: 'teacher' };
export const SALES_A: AuthUser = { id: 'a1000000-0000-4000-8000-00000000000a', email: null, role: 'sales' };
export const SALES_B: AuthUser = { id: 'b1000000-0000-4000-8000-00000000000b', email: null, role: 'sales' };
const USERS: Record<string, AuthUser> = { admin: ADMIN, teacher: TEACHER, salesA: SALES_A, salesB: SALES_B };
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};

export type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';
export type InjectArgs = { method: Method; url: string; token?: 'admin' | 'teacher' | 'salesA' | 'salesB'; body?: object; headers?: Record<string, string> };

type More = (b: TestingModuleBuilder) => TestingModuleBuilder;
const same: More = (b) => b;

/**
 * Boots the money modules with the mocks; `call` defaults to the admin token. `resolver`: e.g. a
 * role minus one key; `more`: a module's own overrides on top (the Stripe module's queries and
 * client).
 */
export function moneyApp(resolver: PermissionResolver = systemResolver, more: More = same) {
  return moneyAppOf(moneyRoot(), resolver, more);
}

/** The same harness on a smaller root module (a feature's own test app, e.g. salesMoneyApp). */
export async function moneyAppOf(
  root: Type | DynamicModule,
  resolver = systemResolver,
  more: More = same,
) {
  const m = mocks();
  const builder = Test.createTestingModule({ imports: [root] })
    .overrideProvider(PERMISSION_RESOLVER).useValue(resolver).overrideProvider(TOKEN_VERIFIER).useValue(verify)
    .overrideProvider(SubscriptionsRepo).useValue(m.subs)
    .overrideProvider(SubscriptionCancelRepo).useValue(m.cancels)
    .overrideProvider(BalanceRepo).useValue(m.balances)
    .overrideProvider(LeadConversion).useValue(m.leads)
    .overrideProvider(StudentActivation).useValue(m.activation)
    .overrideProvider(CommissionBell).useValue(m.commissionBell)
    .overrideProvider(CourseDueRepo).useValue(m.courseDue)
    .overrideProvider(CourseDraftRepo).useValue(m.drafts)
    .overrideProvider(StudentStatusRepo).useValue(m.statuses)
    .overrideProvider(StudentTrialRepo).useValue(m.trials)
    .overrideProvider(AlertsRepo).useValue(m.alerts)
    .overrideProvider(AdminTasksRepo).useValue(m.tasks)
    .overrideProvider(PaymentsRepo).useValue(m.payments)
    .overrideProvider(PaymentReceivedRepo).useValue(m.received)
    .overrideProvider(PaymentAttachmentsRepo).useValue(m.attachments)
    .overrideProvider(PayoutsRepo).useValue(m.payouts)
    .overrideProvider(EarningsRepo).useValue(m.earnings)
    .overrideProvider(CorrectionsRepo).useValue(m.corrections)
    .overrideProvider(ExpensesRepo).useValue(m.expenses)
    .overrideProvider(FxService).useValue(m.fx)
    .overrideProvider(InvoicesRepo).useValue(m.invoices)
    .overrideProvider(TeachersRepo).useValue(m.teachers)
    .overrideProvider(StudentAccess).useValue(m.access)
    .overrideProvider(AuditService).useValue(m.audit)
    .overrideProvider(SettingsService).useValue(m.settings)
    .overrideProvider(StorageService).useValue(m.storage)
    .overrideProvider(PricingService).useValue(m.pricing)
    .overrideProvider(PriceTables).useValue(m.tables)
    .overrideProvider(SalesRepo).useValue(m.sales)
    .overrideProvider(SalesFamilyRepo).useValue(m.family)
    .overrideProvider(InboundMedia).useValue(m.media)
    .overrideProvider(InboundMediaRepo).useValue(m.mediaQueries);
  const mod = await more(builder).compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { rawBody: true }); // as main.ts
  app.useGlobalInterceptors(ResponseCheckInterceptor.fromEnv());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = ({ method, url, token = 'admin', body, headers = {} }: InjectArgs) =>
    app.inject({ method, url, headers: { ...headers, authorization: `Bearer ${token}` }, payload: body });
  return { app, m, call };
}
