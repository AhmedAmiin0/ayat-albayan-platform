import { describe, expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { paymentLinkErrorText } from './errors';

describe('paymentLinkErrorText', () => {
  it('the refusals of the package behind the link are said, not the generic line', () => {
    const e = (status: number, code: string) => new ApiError(status, { code });
    expect(paymentLinkErrorText(e(409, 'duplicate_open_package'))).toBe(
      t.salesMoney.error.duplicate_open_package,
    );
    expect(paymentLinkErrorText(e(400, 'renewal_overlaps_current'))).toBe(
      t.salesMoney.error.renewal_overlaps_current,
    );
  });

  it('a link code keeps its own wording; an unknown one is the fallback', () => {
    expect(paymentLinkErrorText(new ApiError(409, { code: 'link_not_open' }))).toBe(
      t.paymentLinks.error.link_not_open,
    );
    expect(paymentLinkErrorText(new ApiError(500, { code: 'made_up' }))).toBe(
      t.paymentLinks.error.generic,
    );
  });

  it.each([
    [409, 'not_unpaid'],
    [409, 'already_paid'],
    [409, 'subscription_cancelled'],
    [409, 'open_link_exists'],
    [403, 'not_your_student'],
  ] as const)('the card link of a package: %s %s is said in its own words', (status, code) => {
    expect(paymentLinkErrorText(new ApiError(status, { code }))).toBe(t.paymentLinks.error[code]);
  });

  it('currency_not_supported names the package currency', () => {
    const e = new ApiError(400, { code: 'currency_not_supported', currency: 'XYZ' });
    expect(paymentLinkErrorText(e)).toBe(
      t.paymentLinks.error.currency_not_supported.replace('{currency}', 'XYZ'),
    );
  });
});
