import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import type { SubscriptionView } from '@/features/finance/subscriptions/api';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { CanPayContext } from './can-pay-context';
import { PackageActions } from './PackageActions';

const PART_PAID: SubscriptionView = { ...WEEKLY, status: 'active', paid: 50 };

const handlers = () => ({
  onPay: vi.fn(),
  onPause: vi.fn(),
  onResume: vi.fn(),
  onCancel: vi.fn(),
});

function open(sub: SubscriptionView, { canPay = true, canPause = true } = {}) {
  const on = handlers();
  render(
    <CanPayContext value={canPay}>
      <PackageActions sub={sub} canPause={canPause} {...on} />
    </CanPayContext>,
  );
  return on;
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('what can be done with one package of the list', () => {
  it('takes a payment and a refund of that package, each as its own kind', () => {
    const on = open(PART_PAID);
    press(t.payments.record);
    press(t.finance.refund);
    expect(on.onPay.mock.calls).toEqual([
      [PART_PAID, 'payment'],
      [PART_PAID, 'refund'],
    ]);
  });

  it('pauses a running package and resumes a paused one', () => {
    const running = open(PART_PAID);
    press(t.coursePause.action);
    expect(running.onPause).toHaveBeenCalledWith(PART_PAID);
    expect(running.onResume).not.toHaveBeenCalled();
    const paused: SubscriptionView = { ...PART_PAID, status: 'paused' };
    const resting = open(paused);
    press(t.coursePause.resume);
    expect(resting.onResume).toHaveBeenCalledWith(paused);
    expect(resting.onPause).not.toHaveBeenCalled();
  });

  it('cancels a package without a payment or a used lesson', () => {
    const unused: SubscriptionView = {
      ...WEEKLY,
      balance: { ...WEEKLY.balance, lessons_used: 0 },
    };
    const on = open(unused);
    expect(screen.queryByRole('button', { name: t.finance.refund })).toBeNull();
    press(t.subscriptions.cancel.action);
    expect(on.onCancel).toHaveBeenCalledWith(unused);
  });

  it('takes no money while the list is not known to be current', () => {
    const on = open(PART_PAID, { canPay: false });
    press(t.payments.record);
    press(t.finance.refund);
    expect(on.onPay).not.toHaveBeenCalled();
  });
});
