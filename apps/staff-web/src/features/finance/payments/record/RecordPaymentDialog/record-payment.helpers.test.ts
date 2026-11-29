import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import {
  currencyOptions,
  defaultAmount,
  dialogTitle,
  dueIn,
  submitLabel,
  uploadOrApiError,
} from '@/features/finance/payments/record/RecordPaymentDialog/record-payment.helpers';

describe('record payment helpers', () => {
  it('a refund defaults to what was paid', () => {
    expect(defaultAmount({ ...WEEKLY, paid: 100 }, 'refund')).toBe('100');
  });

  it('owes nothing for a refund or another currency', () => {
    expect(dueIn(WEEKLY, { kind: 'refund', currency: WEEKLY.currency })).toBeNull();
    expect(dueIn(WEEKLY, { kind: 'payment', currency: 'XYZ' })).toBeNull();
    expect(dueIn(null, { kind: 'payment', currency: WEEKLY.currency })).toBeNull();
    expect(dueIn(WEEKLY, { kind: 'payment', currency: WEEKLY.currency })).not.toBeNull();
  });

  it('titles a refund, a picked package and an empty dialog', () => {
    expect(dialogTitle(WEEKLY, true)).toBe(t.finance.refundTitle);
    expect(dialogTitle(null, false)).toBe(t.payments.record);
    expect(dialogTitle(WEEKLY, false)).not.toBe(t.payments.record);
  });

  it('labels the submit while saving, for a refund and for a payment', () => {
    expect(submitLabel(true, true)).toBe(t.payments.uploading);
    expect(submitLabel(false, true)).toBe(t.finance.refund);
    expect(submitLabel(false, false)).toBe(t.payments.record);
  });

  it('offers the package currency first, once', () => {
    const options = currencyOptions(WEEKLY.currency);
    expect(options[0]).toBe(WEEKLY.currency);
    expect(options.filter((c) => c === WEEKLY.currency)).toHaveLength(1);
  });

  it('names an offline save, a failed upload and anything else', () => {
    expect(uploadOrApiError(new TypeError('x'))).toBe(t.payments.mobile.offline);
    const storage = Object.assign(new Error('x'), { name: 'StorageError' });
    expect(uploadOrApiError(storage)).toBe(t.payments.mobile.uploadFailed);
    expect(uploadOrApiError(new Error('x'))).toBe(t.common.error);
  });
});
