import { describe, expect, it } from 'vitest';
import { amountWithSign, formatAmount, withSign } from './money-text';

const NBSP = '\u00A0';

describe('withSign', () => {
  it('joins a written amount and its sign with a no-break space', () => {
    expect(withSign('56', '$')).toBe(`56${NBSP}$`);
    expect(withSign('56', '$')).not.toContain(' ');
  });

  it('keeps an isolated or signed amount as it was written', () => {
    expect(withSign('⁦+1,500⁩', 'ر.س')).toBe(`⁦+1,500⁩${NBSP}ر.س`);
  });
});

describe('amountWithSign', () => {
  it.each(['ر.س', 'د.إ', 'ر.ق', 'د.ك', 'ر.ع', '$'])('%s stays on its amount', (sign) => {
    expect(amountWithSign(1061, sign)).toBe(`1,061${NBSP}${sign}`);
  });

  it('zero and small amounts get the same joiner', () => {
    expect(amountWithSign(0, '$')).toBe(`0${NBSP}$`);
    expect(amountWithSign(5, 'KD')).toBe(`5${NBSP}KD`);
  });
});

describe('formatAmount', () => {
  it('Western digits with a comma per thousand', () => {
    expect([5, 999, 1061, 1234567].map(formatAmount)).toEqual(['5', '999', '1,061', '1,234,567']);
  });

  it('rounds to 2 decimals and groups only the whole part', () => {
    expect(formatAmount(1200.1 + 850.2 + 640.3)).toBe('2,690.6');
    expect(formatAmount(1234.5678)).toBe('1,234.57');
    expect(formatAmount(0.1 + 0.2)).toBe('0.3');
  });

  it('keeps the minus sign of a refund in front', () => {
    expect(formatAmount(-1234.5)).toBe('-1,234.5');
  });
});
