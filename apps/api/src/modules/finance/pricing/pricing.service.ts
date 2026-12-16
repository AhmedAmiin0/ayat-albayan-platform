import {
  currencyForCountry,
  PACKAGE_IDS,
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
import { FxService } from '@/modules/finance/fx/fx.service';
import { PriceTables, type PriceListRow } from '@/modules/finance/price-lists';
import type { CatalogQuery, PriceListQueryParams, QuoteQuery } from '@ab/shared';

/**
 * Site prices in the guardian's currency (docs/08); USD goes through FxService. Each call prices
 * from the version it is given (a student's pinned one), else the current one (docs/71 Part 4).
 */
@Injectable()
export class PricingService {
  constructor(
    private readonly fx: FxService,
    private readonly tables: PriceTables,
  ) {}

  async catalog(q: CatalogQuery, version?: PriceListRow): Promise<CatalogResponse> {
    const { country, duration } = q;
    const [fx, { data: table }] = await Promise.all([this.usdRate(country), this.of(version)]);
    const priced = (p: PricedPackage) =>
      quote({ ...p, table, country, students: 1, discount: 0, usdRate: fx?.rate });
    // Weekly is also sold at 90 minutes, a length outside the catalog's: listed once, last.
    const packages = [
      ...PACKAGE_IDS.map((tier) => priced({ tier, duration })),
      priced({ tier: WEEKLY.id, duration: WEEKLY.duration }),
    ];
    const currency = currencyForCountry(country).iso;
    return { country: siteCountry(country), currency, duration, packages, fx };
  }

  async quote(q: QuoteQuery, version?: PriceListRow): Promise<QuoteResponse> {
    const [fx, { data: table }] = await Promise.all([this.usdRate(q.country), this.of(version)]);
    return { ...quote({ ...q, table, usdRate: fx?.rate }), fx };
  }

  async list(q: PriceListQueryParams, version?: PriceListRow): Promise<PriceListResponse> {
    const [fx, { data: table }] = await Promise.all([this.usdRate(q.country), this.of(version)]);
    return { ...priceList({ ...q, table, usdRate: fx?.rate }), fx };
  }

  private of(version: PriceListRow | undefined): Promise<PriceListRow> {
    return version ? Promise.resolve(version) : this.tables.current();
  }

  private usdRate(country: string | undefined): Promise<FxRate | null> {
    if (currencyForCountry(country).iso !== 'USD') return Promise.resolve(null);
    return this.fx.rateSarTo('USD');
  }
}
