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
import type { CatalogQuery, PriceListQueryParams, QuoteQuery } from '@ab/shared';

/** Site prices in the guardian's currency (docs/08); USD goes through FxService. */
@Injectable()
export class PricingService {
  constructor(private readonly fx: FxService) {}

  async catalog({ country, duration }: CatalogQuery): Promise<CatalogResponse> {
    const fx = await this.usdRate(country);
    const priced = (p: PricedPackage) =>
      quote({ ...p, country, students: 1, discount: 0, usdRate: fx?.rate });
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
    return { ...quote({ ...q, usdRate: fx?.rate }), fx };
  }

  async list(q: PriceListQueryParams): Promise<PriceListResponse> {
    const fx = await this.usdRate(q.country);
    return { ...priceList({ ...q, usdRate: fx?.rate }), fx };
  }

  private usdRate(country: string | undefined): Promise<FxRate | null> {
    if (currencyForCountry(country).iso !== 'USD') return Promise.resolve(null);
    return this.fx.rateSarTo('USD');
  }
}
