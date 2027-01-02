import { describe, expect, it, vi } from 'vitest';
import type { SubscriptionCancel, SubscriptionCreator } from '@/modules/finance/subscriptions';
import { LinkPackages } from '@/modules/finance/stripe/links/link-packages';
import type { LinkRow, PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { SUB_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';

const NOW = new Date('2026-11-29T12:00:00Z');
const OVER = { expires_at: '2026-11-01T00:00:00Z' };
const expired = linkRow(OVER);

function setup(input: { madeBy: string; booked: number; others?: LinkRow[] }) {
  const cancels = {
    view: vi.fn(async () => ({ id: SUB_ID, student: { id: 'st' }, status: 'unpaid', paid: 0 })),
    check: vi.fn(async () => ({ block: null, booked: input.booked })),
    cancel: vi.fn(async () => undefined),
  };
  const repo = {
    forStudent: vi.fn(async () => [expired, ...(input.others ?? [])]),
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

  it.each([
    ['a new link may still be paid for it', {}, 0],
    ['that link is over, and its payment is under way', { ...OVER, processing: true }, 0],
    ['that link is over too', OVER, 1],
    ['that link was cancelled', { status: 'cancelled' }, 1],
    ['that link sells another package', { subscription_id: 'another' }, 1],
  ])('%s', async (_name, patch, cancelled) => {
    const byHand = linkRow({ id: 'by-hand', client_request_id: 'by-hand', ...patch });
    const made = { madeBy: expired.client_request_id, booked: 0, others: [byHand] };
    const { packages, cancels } = setup(made);
    await packages.release({ subscriptionId: SUB_ID, requestId: made.madeBy }, 'actor');
    expect(cancels.cancel).toHaveBeenCalledTimes(cancelled);
  });
});
