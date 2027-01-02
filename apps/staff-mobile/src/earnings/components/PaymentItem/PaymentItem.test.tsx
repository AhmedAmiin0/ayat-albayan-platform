import { render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { PAYMENT } from '@/earnings/testing/fixtures';
import { egp } from '@/earnings/lib/format';
import { PaymentItem } from './PaymentItem';

const VOIDED = { ...PAYMENT, voided_at: '2026-10-03T09:00:00Z', void_reason: 'دُفع مرتين' };
const said = t.finance.voided.replace('{reason}', 'دُفع مرتين');
const struck = { textDecorationLine: 'line-through' as const };

test('a voided payment says so and why, its amount struck through', async () => {
  await render(<PaymentItem payment={VOIDED} />);
  expect(screen.getByText(egp(PAYMENT.amount))).toHaveStyle(struck);
  expect(screen.getByText(said)).toBeTruthy();
});

test('a line through the text cannot be heard: the amount is read as voided', async () => {
  await render(<PaymentItem payment={VOIDED} />);
  const heard = [egp(PAYMENT.amount), t.finance.voidedColumn].join(t.common.listSeparator);
  expect(screen.getByLabelText(heard)).toBeTruthy();
});

test('voided without a reason: it says voided, no reason left hanging', async () => {
  await render(<PaymentItem payment={{ ...VOIDED, void_reason: null }} />);
  expect(screen.getByText(t.finance.voidedColumn)).toBeTruthy();
});

test('a paid one does not', async () => {
  await render(<PaymentItem payment={PAYMENT} />);
  expect(screen.getByText(egp(PAYMENT.amount))).not.toHaveStyle(struck);
  expect(screen.queryByText(new RegExp(t.finance.voided.split(':')[0] ?? ''))).toBeNull();
  expect(screen.getByLabelText(egp(PAYMENT.amount))).toBeTruthy();
});
