import { describe, expect, it, vi } from 'vitest';
import type { SubscriptionCancel } from '@/modules/finance/subscriptions';
import { LinkPackages } from '@/modules/finance/stripe/links/link-packages';
import type { PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

const NOW = new Date('2026-11-29T12:00:00Z');
const expired = (patch: object = {}) => linkRow({ expires_at: '2026-11-01T00:00:00Z', ...patch });

function setup(links: ReturnType<typeof linkRow>[], booked = 0) {
  const cancels = {
    view: vi.fn(async () => ({ id: 's1', status: 'unpaid', paid: 0 })),
    check: vi.fn(async () => ({ block: null, booked })),
    cancel: vi.fn(async () => undefined),
  };
  const repo = { forStudent: vi.fn(async () => links) };
  const packages = new LinkPackages(
    repo as unknown as PaymentLinksRepo,
    cancels as unknown as SubscriptionCancel,
  );
  return { packages, cancels };
}

describe('LinkPackages: which packages an unusable link cancels', () => {
  it('an expired link that made its package cancels it', async () => {
    const { packages, cancels } = setup([expired()]);
    await packages.releaseStale('st', 'actor', NOW);
    expect(cancels.cancel).toHaveBeenCalledTimes(1);
  });

  it('a link made for an existing package never cancels it', async () => {
    const { packages, cancels } = setup([expired({ owns_package: false })]);
    await packages.releaseStale('st', 'actor', NOW);
    expect(cancels.cancel).not.toHaveBeenCalled();
  });

  it('a package with booked lessons is never cancelled by a link, only by a person', async () => {
    const { packages, cancels } = setup([expired()], 8);
    await packages.releaseStale('st', 'actor', NOW);
    expect(cancels.cancel).not.toHaveBeenCalled();
  });
});
