import { describe, expect, it } from 'vitest';
import { fill, money } from '.';

describe('the words of a payment link', () => {
  it('fill puts each value in its place, every time it stands there, and leaves the rest', () => {
    const text = fill('{name}: {amount} {currency}، {amount} {other}', {
      name: 'سهيلة',
      amount: '120',
      currency: 'ر.س',
    });
    expect(text).toBe('سهيلة: 120 ر.س، 120 {other}');
  });

  it('money writes whole amounts without decimals and the others with two', () => {
    expect([money(120), money(12.5), money(0.25)]).toEqual(['120', '12.50', '0.25']);
  });
});
