import { describe, expect, it } from 'vitest';
import { salesPayMethodSchema } from '../subscribe.schemas';

describe('salesPayMethodSchema', () => {
  it('offers a bank transfer or an online payment link', () => {
    expect(salesPayMethodSchema.options).toEqual(['bank', 'online']);
  });
  it('rejects a method a salesperson cannot take', () => {
    expect(salesPayMethodSchema.safeParse('cash').success).toBe(false);
  });
});
