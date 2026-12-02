import { t } from '@ab/mobile-kit';
import { submitLabel } from './submit-label';

describe('submitLabel', () => {
  it('names the payment link when paying online', () => {
    expect(submitLabel(true, false)).toBe(t.paymentLinks.create);
    expect(submitLabel(true, true)).toBe(t.paymentLinks.creating);
  });

  it('names the saved subscription for a bank transfer', () => {
    expect(submitLabel(false, false)).toBe(t.salesMoney.saveSubscription);
    expect(submitLabel(false, true)).toBe(t.salesMoney.saving);
  });
});
