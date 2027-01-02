import { describe, expect, it } from 'vitest';
import { StripeGateModule } from '@/modules/finance/stripe/gate';
import { PaymentLinksModule } from '@/modules/finance/stripe/links';
import { StripePayModule } from '@/modules/finance/stripe/pay';
import { RenewalsModule } from '@/modules/finance/stripe/renewals';
import { StripeTestModule } from '@/modules/finance/stripe/stripe.module';
import { StripeWebhookModule } from '@/modules/finance/stripe/webhook';

const PAYMENTS = [StripeGateModule, PaymentLinksModule, StripePayModule, StripeWebhookModule];
/** The renewals make payment links, so their job runs only where links can be paid. */
const ROUTES = [...PAYMENTS, RenewalsModule];

describe('the env half of the Stripe gate (stripeFeatureOn: env.stripe.test.ts)', () => {
  it('off (unset or anything but test / live): an empty module (no controller, no provider, no import)', () => {
    for (const env of [{}, { FEATURE_STRIPE: '1' }, { FEATURE_STRIPE: 'Live' }]) {
      expect(StripeTestModule.register(env)).toEqual({ module: StripeTestModule });
    }
  });

  it.each(['test', 'live'])('FEATURE_STRIPE=%s: every route', (mode) => {
    expect(StripeTestModule.register({ FEATURE_STRIPE: mode }).imports).toEqual(ROUTES);
  });
});
