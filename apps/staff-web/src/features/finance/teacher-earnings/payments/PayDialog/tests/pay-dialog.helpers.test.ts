import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { moneyText } from '@/features/finance/subscriptions';
import {
  payErrorText,
  paySummary,
} from '@/features/finance/teacher-earnings/payments/PayDialog/pay-dialog.helpers';

const storageError = Object.assign(new Error('upload'), { name: 'StorageError' });

describe('payErrorText', () => {
  it('reads no answer as offline', () => {
    expect(payErrorText(new TypeError('fetch failed'))).toBe(t.payments.mobile.offline);
  });

  it('reads a storage failure as the upload line', () => {
    expect(payErrorText(storageError)).toBe(t.payments.mobile.uploadFailed);
  });

  it('falls back to the generic line', () => {
    expect(payErrorText(new Error('boom'))).toBe(t.common.error);
  });
});

describe('paySummary', () => {
  it('names the whole balance when nothing is ticked', () => {
    expect(paySummary(new Map(), 50)).toBe(`${t.earnings.payAll}: ${moneyText(50, 'EGP')}`);
  });

  it('counts the ticked sessions', () => {
    const selected = new Map([['a', 1]]);
    expect(paySummary(selected, 20)).toBe(
      t.earnings.chosenSummary.replace('{count}', '1').replace('{amount}', moneyText(20, 'EGP')),
    );
  });
});
