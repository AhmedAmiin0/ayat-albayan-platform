import { describe, expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { paymentLinkErrorText } from './errors';

describe('paymentLinkErrorText', () => {
  it('the refusals of the package behind the link say to pay the open package, not the generic line', () => {
    const e = (status: number, code: string) => new ApiError(status, { code });
    const duplicate = paymentLinkErrorText(e(409, 'duplicate_open_package'));
    expect(duplicate).toBe(t.paymentLinks.error.duplicate_open_package);
    const overlap = paymentLinkErrorText(e(400, 'renewal_overlaps_current'));
    expect(overlap).toBe(t.paymentLinks.error.renewal_overlaps_current);
  });

  it('a link code keeps its own wording; an unknown one is the fallback', () => {
    expect(paymentLinkErrorText(new ApiError(409, { code: 'link_not_open' }))).toBe(t.paymentLinks.error.link_not_open);
    expect(paymentLinkErrorText(new ApiError(500, { code: 'made_up' }))).toBe(t.paymentLinks.error.generic);
  });
});
