import { balanceOf, OLD_SUB_ID, SUB_ID, subscription } from '@/payments/fixtures';
import { bookedMeanwhile, resumedPackage } from '@/payments/lib/payment-form';

const balance = balanceOf(subscription({ id: OLD_SUB_ID }), subscription({ paid: 40 }));
const last = { subscriptionId: SUB_ID, amount: 20, standing: 40, status: 'error' } as const;

test('a payment without an answer: its package, while the paid sum is the same', () => {
  expect(resumedPackage(balance, last)).toBe(SUB_ID);
  expect(resumedPackage(balance, { ...last, standing: 0 })).toBeUndefined();
});

test('none sent, or answered, or the package takes no payment any more', () => {
  expect(resumedPackage(balance, undefined)).toBeUndefined();
  expect(resumedPackage(balance, { ...last, status: 'success' })).toBeUndefined();
  const cancelled = subscription({ paid: 40, status: 'cancelled', cancel_kind: 'unused' });
  expect(resumedPackage({ ...balanceOf(cancelled), current: null }, last)).toBeUndefined();
});

describe('a payment without an answer that the balance counts by now', () => {
  const at = (paid: number) => balanceOf(subscription({ paid }));

  test('its package has just that much more paid', () => {
    expect(bookedMeanwhile(at(60), last)).toBe(last);
    expect(bookedMeanwhile(at(40.3), { ...last, amount: 0.1, standing: 40.2 })).toBeDefined();
  });

  test('nothing or another sum was paid since, or on another package', () => {
    expect(bookedMeanwhile(at(40), last)).toBeUndefined();
    expect(bookedMeanwhile(at(70), last)).toBeUndefined();
    expect(bookedMeanwhile(at(60), { ...last, subscriptionId: OLD_SUB_ID })).toBeUndefined();
  });

  test('none sent, or its answer came', () => {
    expect(bookedMeanwhile(at(60), undefined)).toBeUndefined();
    expect(bookedMeanwhile(at(60), { ...last, status: 'success' })).toBeUndefined();
  });
});
