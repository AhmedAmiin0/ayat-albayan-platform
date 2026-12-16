import { linkRowOf, paymentLinkUrl } from '@ab/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LinkViews } from '@/modules/finance/stripe/links/link-views';

// docs/72 Part 6: the payment page a family gets is served by the api and opens in the browser
// (Stripe's checkout), a shared row of the links table.
describe('payment links against the links table', () => {
  afterEach(() => vi.unstubAllEnvs());

  it("the pay page is the api's shared /pay/", () => {
    vi.stubEnv('API_PUBLIC_URL', 'https://api.ayatalbayan.com');
    const url = paymentLinkUrl(new LinkViews().payOrigin(), 'tok');
    expect(linkRowOf(url)).toMatchObject({
      audience: 'shared',
      host: 'api.ayatalbayan.com',
      prefix: '/pay/',
    });
  });

  it('without API_PUBLIC_URL the local api matches no row', () => {
    vi.stubEnv('API_PUBLIC_URL', '');
    expect(linkRowOf(paymentLinkUrl(new LinkViews().payOrigin(), 'tok'))).toBeNull();
  });
});
