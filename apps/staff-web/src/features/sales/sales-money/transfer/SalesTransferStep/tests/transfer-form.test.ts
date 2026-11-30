import { describe, expect, it } from 'vitest';
import { OPEN_SUB } from '@/features/sales/sales-money/sales-money-fixture';
import {
  amountOk,
  firstPick,
  formFor,
} from '@/features/sales/sales-money/transfer/SalesTransferStep/transfer-form';

const other = { ...OPEN_SUB, id: 'sub-2' };

describe('formFor', () => {
  it('starts at the amount still due', () => {
    const form = formFor({ ...OPEN_SUB, due: 120, price: 300 }, '2026-11-30');
    expect(form).toEqual({ amount: '120', day: '2026-11-30', note: '' });
  });

  it('starts at the full price when nothing is due, and empty with no package', () => {
    expect(formFor({ ...OPEN_SUB, due: 0, price: 300 }, 'd').amount).toBe('300');
    expect(formFor(undefined, 'd').amount).toBe('');
  });
});

describe('firstPick', () => {
  it('takes the package fixed by step 1 over the offered ones', () => {
    expect(firstPick(other, [OPEN_SUB])).toBe('sub-2');
  });

  it('takes the only package offered, and none of two or none', () => {
    expect(firstPick(null, [OPEN_SUB])).toBe(OPEN_SUB.id);
    expect(firstPick(null, [OPEN_SUB, other])).toBe('');
    expect(firstPick(null, [])).toBe('');
  });
});

describe('amountOk', () => {
  it('needs a positive amount, Arabic digits included', () => {
    expect(amountOk('١٢٠')).toBe(true);
    expect(amountOk('0')).toBe(false);
    expect(amountOk('')).toBe(false);
    expect(amountOk('abc')).toBe(false);
  });
});
