import {
  PACKAGE_IDS,
  parseDiscount,
  PRICE_TABLE_V1,
  priceList,
  PRICING_DURATIONS,
  quote,
  roundingSchema,
  WEEKLY,
  type PriceListResponse,
  type PriceTable,
  type PricedPackage,
  type Quote,
} from '@ab/money';
import { quoteQuerySchema } from '@ab/shared';
import type { CatalogResponse, FxRate, QuoteResponse } from './api';

// Test double for GET /pricing/quote, /pricing/list and /pricing/catalog: answers the way
// PricingService does (the shared `quote` at a fixed rate) so component tests see real catalog
// numbers.

export const FAKE_FX: FxRate = {
  quote: 'USD',
  rate: 0.266667,
  date: '2026-10-02T00:00:01+00:00',
  provider: 'open.er-api.com',
  fallback: false,
  ageHours: null,
};

function options(params: URLSearchParams, table: PriceTable) {
  const country = params.get('country');
  return {
    country,
    duration: PRICING_DURATIONS.find((d) => String(d) === params.get('duration')) ?? 45,
    students: Number(params.get('students') ?? 1),
    discount: parseDiscount(params.get('discount') ?? '0'),
    // A rounding the API does not know throws, as its 400 would fail the request.
    rounding: roundingSchema.optional().parse(params.get('rounding') ?? undefined),
    usdRate: FAKE_FX.rate,
    fx: country ? null : FAKE_FX,
    table,
  };
}

type Asked = ReturnType<typeof options>;
type Answer = QuoteResponse | CatalogResponse | PriceListResponse;

function catalog({ fx, ...o }: Asked): CatalogResponse {
  const priced = (p: PricedPackage) => quote({ ...o, ...p, students: 1, discount: 0 });
  const packages: Quote[] = [
    ...PACKAGE_IDS.map((tier) => priced({ tier, duration: o.duration })),
    priced({ tier: WEEKLY.id, duration: WEEKLY.duration }),
  ];
  const first = packages[0];
  if (!first) throw new Error('empty catalog');
  return { country: first.country, currency: first.currency, duration: o.duration, packages, fx };
}

const list = ({ fx, ...o }: Asked): PriceListResponse => ({ ...priceList(o), fx });

/** Read as the API reads it: weekly alone takes 90 minutes, and opens on it. */
function single({ fx, usdRate, table }: Asked, params: URLSearchParams): QuoteResponse {
  const asked = quoteQuerySchema.parse(Object.fromEntries(params));
  return { ...quote({ ...asked, usdRate, table }), fx };
}

const ANSWERS: Readonly<Record<string, (asked: Asked, params: URLSearchParams) => Answer>> = {
  '/pricing/catalog': catalog,
  '/pricing/list': list,
};

/** A resolved value for a pricing read, priced from `table` (version 1 unless a test says). */
export function fakePricingApi(path: string, table: PriceTable = PRICE_TABLE_V1): Answer {
  const url = new URL(path, 'http://api.test');
  const answer = ANSWERS[url.pathname] ?? single;
  return answer(options(url.searchParams, table), url.searchParams);
}
