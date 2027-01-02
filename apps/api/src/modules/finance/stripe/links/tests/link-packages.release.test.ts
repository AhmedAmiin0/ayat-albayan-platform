import { describe, expect, it, vi } from 'vitest';
import type { SubscriptionCancel, SubscriptionCreator } from '@/modules/finance/subscriptions';
import { LinkPackages } from '@/modules/finance/stripe/links/link-packages';
import type { PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

const NOW = new Date('2026-11-29T12:00:00Z');
const expired = linkRow({ expires_at: '2026-11-01T00:00:00Z' });

function setup(input: { madeBy: string; booked: number }) {
  const cancels = {
    view: vi.fn(async () => ({ id: 's1', status: 'unpaid', paid: 0 })),
    check: vi.fn(async () => ({ block: null, booked: input.booked })),
    cancel: vi.fn(async () => undefined),
  };
  const repo = {
    forStudent: vi.fn(async () => [expired]),
    packageRequestId: vi.fn(async () => input.madeBy),
  };
  const packages = new LinkPackages(
    repo as unknown as PaymentLinksRepo,
    cancels as unknown as SubscriptionCancel,
    {} as SubscriptionCreator,
  );
  return { packages, cancels };
}

describe('LinkPackages: which packages an unusable link cancels', () => {
  it('an expired link that made its package cancels it', async () => {
    const { packages, cancels } = setup({ madeBy: expired.client_request_id, booked: 0 });
    await packages.releaseStale('st', 'actor', NOW);
    expect(cancels.cancel).toHaveBeenCalledTimes(1);
  });

  it('a package with booked lessons is never cancelled by a link, only by a person', async () => {
    const { packages, cancels } = setup({ madeBy: expired.client_request_id, booked: 8 });
    await packages.releaseStale('st', 'actor', NOW);
    expect(cancels.cancel).not.toHaveBeenCalled();
  });

  it('a package that existed before the link stays', async () => {
    const { packages, cancels } = setup({ madeBy: 'another-form', booked: 0 });
    await packages.releaseStale('st', 'actor', NOW);
    expect(cancels.cancel).not.toHaveBeenCalled();
  });
});
