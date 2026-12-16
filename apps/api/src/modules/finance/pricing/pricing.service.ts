import {
  currencyForCountry,
  PACKAGE_IDS,
  PRICE_TABLE_V1,
  priceList,
  quote,
  siteCountry,
  WEEKLY,
  type CatalogResponse,
  type FxRate,
  type PricedPackage,
  type PriceListResponse,
  type QuoteResponse,
} from '@ab/money';
import { Injectable } from '@nestjs/common';
import { FxService } from '@/modules/finance/fx';
import type { PriceListRow } from '@/modules/finance/price-lists';
import type { CatalogQuery, PriceListQueryParams, QuoteQuery } from '@ab/shared';

const V1 = PRICE_TABLE_V1;

/** Site prices in the guardian's currency (docs/08); USD goes through FxService. */
@Injectable()
export class PricingService {
  constructor(private readonly fx: FxService) {}

  async catalog({ country, duration }: CatalogQuery): Promise<CatalogResponse> {
    const fx = await this.usdRate(country);
    const priced = (p: PricedPackage) =>
      quote({ ...p, country, students: 1, discount: 0, usdRate: fx?.rate, table: V1 });
    // Weekly is also sold at 90 minutes, a length outside the catalog's: listed once, last.
    const packages = [
      ...PACKAGE_IDS.map((tier) => priced({ tier, duration })),
      priced({ tier: WEEKLY.id, duration: WEEKLY.duration }),
    ];
    const currency = currencyForCountry(country).iso;
    return { country: siteCountry(country), currency, duration, packages, fx };
  }

  async quote(q: QuoteQuery): Promise<QuoteResponse> {
    const fx = await this.usdRate(q.country);
    return { ...quote({ ...q, usdRate: fx?.rate, table: V1 }), fx };
  }

  /** Without a version, version 1's table. */
  async list(q: PriceListQueryParams, row?: PriceListRow): Promise<PriceListResponse> {
    const fx = await this.usdRate(q.country);
    const table = row?.data ?? V1;
    return { ...priceList({ ...q, usdRate: fx?.rate, table }), fx };
  }

  private usdRate(country: string | undefined): Promise<FxRate | null> {
    if (currencyForCountry(country).iso !== 'USD') return Promise.resolve(null);
    return this.fx.rateSarTo('USD');
  }
}
