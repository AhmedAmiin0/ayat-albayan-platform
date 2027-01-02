// HTTP harness of the Stripe test build (test-only). The test file sets FEATURE_STRIPE first (vi.hoisted),
// so AppModule mounts StripeTestModule; the money harness's mocks plus the Stripe module's own.
import { systemResolver } from '@/common/auth/auth.guard';
import type { PermissionResolver } from '@/common/auth/permissions';
import { PushService } from '@/common/push/push.service';
import { SalesTeacherAssign } from '@/modules/sales/sales-money';
import { moneyAppOf } from '@/modules/finance/subscriptions/tests/test-app';
import { STRIPE_FACTORY } from '@/modules/finance/stripe/gate/stripe-clients';
import { AutomaticLinksRepo } from '@/modules/finance/stripe/links/automatic';
import { PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import { PayLimit } from '@/modules/finance/stripe/pay/pay-limit';
import { RenewalMessagesRepo } from '@/modules/finance/stripe/renewals/send';
import { RenewalFactsService, RenewalsRepo } from '@/modules/finance/stripe/renewals/store';
import { StripeEventsRepo } from '@/modules/finance/stripe/webhook/stripe-events.repo';
import { stripeMocks } from './stripe-mocks.fakes';
import { stripeRoot } from './stripe-root.fakes';

export async function stripeApp(resolver: PermissionResolver = systemResolver) {
  const s = stripeMocks();
  const app = await moneyAppOf(stripeRoot(), resolver, (b) =>
    b
      .overrideProvider(PaymentLinksRepo).useValue(s.links)
      .overrideProvider(AutomaticLinksRepo).useValue(s.automatic)
      .overrideProvider(RenewalsRepo).useValue(s.renewals)
      .overrideProvider(RenewalFactsService).useValue(s.facts)
      .overrideProvider(RenewalMessagesRepo).useValue(s.renewalMessages)
      .overrideProvider(StripeEventsRepo).useValue(s.events)
      .overrideProvider(PayLimit).useValue(s.limit)
      .overrideProvider(PushService).useValue(s.push)
      .overrideProvider(SalesTeacherAssign).useValue(s.teachers)
      .overrideProvider(STRIPE_FACTORY).useValue(() => s.stripe),
  );
  /** A webhook POST with Stripe's header (no bearer token). */
  const hook = (body: string, signature: string) =>
    app.app.inject({ method: 'POST', url: '/webhooks/stripe', headers: { 'content-type': 'application/json', 'stripe-signature': signature }, payload: body });
  return { ...app, s, hook };
}
