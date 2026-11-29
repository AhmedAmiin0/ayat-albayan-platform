import { describe, expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { paymentLinkErrorText } from './errors';

describe('paymentLinkErrorText', () => {
  it('the refusals of the package behind the link are said, not the generic line', () => {
    const e = (status: number, code: string) => new ApiError(status, { code });
    expect(paymentLinkErrorText(e(409, 'duplicate_open_package'))).toBe(t.salesMoney.error.duplicate_open_package);
    expect(paymentLinkErrorText(e(400, 'renewal_overlaps_current'))).toBe(t.salesMoney.error.renewal_overlaps_current);
  });

  it('a link code keeps its own wording; an unknown one is the fallback', () => {
    expect(paymentLinkErrorText(new ApiError(409, { code: 'link_not_open' }))).toBe(t.paymentLinks.error.link_not_open);
    expect(paymentLinkErrorText(new ApiError(500, { code: 'made_up' }))).toBe(t.paymentLinks.error.generic);
  });
});
