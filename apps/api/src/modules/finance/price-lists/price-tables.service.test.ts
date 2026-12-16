import { describe, expect, it } from 'vitest';
import { PriceTables } from '@/modules/finance/price-lists';

describe('PriceTables until the versions store is wired', () => {
  it('refuses to answer rather than price from a guessed table', async () => {
    await expect(new PriceTables().current()).rejects.toThrow('not wired');
  });
});
