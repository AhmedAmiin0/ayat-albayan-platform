import { PRICE_TABLE_V1, priceList } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import { describe, expect, it, vi } from 'vitest';
import type { FxService } from '@/modules/finance/fx/fx.service';
import type { PriceTables } from '@/modules/finance/price-lists';
import { aPriceListRow } from '@/modules/finance/price-lists/testing';
import { fakePriceTables } from '@/modules/finance/price-lists/tests/price-tables.fakes';
import { PricingService } from './pricing.service';

const CHOICE = { country: 'SA', students: 1, discount: 0 };

function service() {
  const rateSarTo = vi.fn(async () => null);
  const tables = fakePriceTables() as unknown as PriceTables;
  return new PricingService({ rateSarTo } as unknown as FxService, tables);
}

describe('PricingService.list prices from the price list it is given', () => {
  it('a published version prices from its own table', async () => {
    const raised = aPriceTable().raisedBy(10).build();
    const row = aPriceListRow().withTable(raised).build();
    const got = await service().list(CHOICE, row);
    expect(got).toEqual({ ...priceList({ ...CHOICE, table: raised }), fx: null });
    expect(got).not.toEqual({ ...priceList({ ...CHOICE, table: PRICE_TABLE_V1 }), fx: null });
  });

  it('without a version prices from the current one', async () => {
    const got = await service().list(CHOICE);
    expect(got).toEqual({ ...priceList({ ...CHOICE, table: PRICE_TABLE_V1 }), fx: null });
  });
});
