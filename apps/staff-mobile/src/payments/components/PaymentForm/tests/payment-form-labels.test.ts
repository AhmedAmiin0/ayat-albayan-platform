import { PAYMENT_METHODS } from '@ab/catalog';
import { t } from '@ab/mobile-kit';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { emptyDraft } from '@/payments/lib/payment-form';
import { methodPills, submitLabel } from '@/payments/components/PaymentForm/payment-form-labels';

const photo: Receipt = {
  uri: 'file:///r.jpg',
  mime: 'image/jpeg',
  bytes: new ArrayBuffer(1),
  size: 1,
};

test('every payment method is a pill with its label', () => {
  const pills = methodPills();
  expect(pills.map((p) => p.value)).toEqual([...PAYMENT_METHODS]);
  expect(pills[0]?.label).toBe(t.enums.paymentMethod[PAYMENT_METHODS[0]]);
});

test('the idle button records the payment', () => {
  expect(submitLabel(false, { ...emptyDraft, receipt: photo })).toBe(t.payments.mobile.record);
});

test('a pending save with a receipt or a file attachment says it is uploading', () => {
  expect(submitLabel(true, { ...emptyDraft, receipt: photo })).toBe(t.payments.uploading);
  const file = { kind: 'file' as const, receipt: photo };
  expect(submitLabel(true, { ...emptyDraft, attachments: [file] })).toBe(t.payments.uploading);
});

test('a pending save with nothing to upload says it is saving', () => {
  expect(submitLabel(true, emptyDraft)).toBe(t.common.saving);
});
