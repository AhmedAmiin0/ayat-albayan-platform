import type { FxRate, SubscriptionCreate } from '@ab/money';
import { describe, expect, it, vi } from 'vitest';
import type { FxService } from '@/modules/finance/fx/fx.service';
import { PricingService } from '@/modules/finance/pricing/pricing.service';
import type { PriceTables } from '@/modules/finance/price-lists';
import { fakePriceTables } from '@/modules/finance/price-lists/tests/price-tables.fakes';
import { subscriptionRow } from '@/modules/finance/subscriptions/list/subscription-row';
import { quoteQueryFor } from '@/modules/finance/subscriptions/subscriptions.dto';

const ACTOR = 'a0000000-0000-4000-8000-000000000001';
const input: SubscriptionCreate = {
  studentId: '5a000000-0000-4000-8000-000000000001',
  startsOn: '2026-10-01',
  clientRequestId: '7d1c6a52-3b7e-4f0e-9a51-2f7c3e9b8a10',
  pricing: { tier: 'weekly', duration: 90, discount: 0 },
};
/** A stored SAR→USD rate from the provider (6 decimals, as open.er-api.com publishes it). */
const USD_RATE: FxRate = {
  quote: 'USD',
  rate: 0.266667,
  date: '2026-10-02T00:00:01Z',
  provider: 'open.er-api.com',
  fallback: false,
  ageHours: null,
};

/** S2's pricing path: the catalog quote for the country (real PricingService over a fake FX). */
async function rowFor(country: string, rate: FxRate = USD_RATE) {
  const fx = { rateSarTo: vi.fn().mockResolvedValue(rate) };
  const tables = fakePriceTables() as unknown as PriceTables;
  const pricing = new PricingService(fx as unknown as FxService, tables);
  const quote = await pricing.quote(quoteQueryFor(input.pricing, country));
  return { row: subscriptionRow(input, quote, ACTOR), fx };
}

describe('subscription FX snapshot (docs/08 §1, §4; R-SUB-01)', () => {
  it('a non-site country is priced in USD and keeps the SAR→USD rate that priced it', async () => {
    const { row, fx } = await rowFor('EG');
    expect(fx.rateSarTo).toHaveBeenCalledWith('USD');
    // weekly, 4 × 90 min: SAR 145 × 0.266667 → $39 (ceil)
    expect(row).toMatchObject({ currency: 'USD', price: 39, duration: 90, fx_rate: 0.266667, fx_date: '2026-10-02T00:00:01Z' });
    expect(row.price_source).toMatchObject({ currency: 'USD', fx: USD_RATE });
  });

  it('weekly is stored at the length chosen, priced for it', async () => {
    const fx = { rateSarTo: vi.fn() } as unknown as FxService;
    const pricing = new PricingService(fx, fakePriceTables() as unknown as PriceTables);
    const short: SubscriptionCreate = { ...input, pricing: { tier: 'weekly', duration: 45, discount: 0 } };
    const quote = await pricing.quote(quoteQueryFor(short.pricing, 'SA'));
    expect(subscriptionRow(short, quote, ACTOR)).toMatchObject({ package: '4', duration: 45, price: 60 });
  });

  it('the peg fallback (no rate ever stored) is snapshotted too, with no provider date', async () => {
    const peg: FxRate = { quote: 'USD', rate: 1 / 3.75, date: null, provider: 'peg', fallback: true, ageHours: null };
    const { row } = await rowFor('GB', peg);
    expect(row).toMatchObject({ currency: 'USD', fx_rate: 1 / 3.75, fx_date: null });
    expect(row.price_source).toMatchObject({ fx: { provider: 'peg', fallback: true } });
  });

  it.each(['SA', 'AE', 'QA', 'KW', 'OM'])('%s keeps its own currency: no FX call, no snapshot', async (country) => {
    const { row, fx } = await rowFor(country);
    expect(fx.rateSarTo).not.toHaveBeenCalled();
    expect(row.currency).not.toBe('USD');
    expect(row).toMatchObject({ fx_rate: null, fx_date: null });
  });
});
