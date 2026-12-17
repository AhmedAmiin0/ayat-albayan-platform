import { PACKAGE_IDS } from '@ab/money';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fxRow, hoursAgo, NOW } from '@/modules/finance/fx/fx.fakes';
import { pricingApp } from './pricing.test-app';

let h: Awaited<ReturnType<typeof pricingApp>>;

beforeAll(async () => {
  h = await pricingApp();
});
afterAll(() => h.app.close());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  h.fetcher.latest.mockClear();
  h.queries.newest.mockResolvedValue(fxRow({ rate: 0.25 }));
});

describe('/pricing access and validation', () => {
  it('is admin-only: a teacher gets 403', async () => {
    expect((await h.get('/pricing/catalog?country=SA', 'teacher')).statusCode).toBe(403);
    expect((await h.get('/pricing/quote?tier=starter', 'teacher')).statusCode).toBe(403);
  });

  it.each([
    'duration=90',
    'duration=abc',
    'country=SAU',
    'country=1',
  ])('catalog ?%s is 400', async (qs) => {
    expect((await h.get(`/pricing/catalog?${qs}`)).statusCode).toBe(400);
  });

  it.each([
    '',
    'tier=gold',
    'tier=starter&count=8',
    'count=0',
    'count=61',
    'count=2.5',
    'tier=starter&students=0',
    'tier=starter&students=7',
    'tier=starter&discount=101',
    'tier=starter&discount=-1',
    'tier=starter&discount=abc',
    'tier=starter&duration=50',
    'tier=starter&duration=90',
    'count=10&duration=90',
  ])('quote ?%s is 400', async (qs) => {
    expect((await h.get(`/pricing/quote?${qs}`)).statusCode).toBe(400);
  });

  it('a 400 is the one validation envelope (z1a)', async () => {
    const res = await h.get('/pricing/catalog?country=SAU');
    expect(res.json()).toMatchObject({ message: 'validation_failed', issues: [expect.objectContaining({ path: 'country' })] });
  });
});

describe('GET /pricing/catalog', () => {
  it('SA, default 45 min: the six site packages in SAR, then weekly at 90, no FX', async () => {
    const res = await h.get('/pricing/catalog?country=sa');
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toMatchObject({ country: 'SA', currency: 'SAR', duration: 45, fx: null });
    expect(body.packages.map((p: { package: string }) => p.package)).toEqual([
      ...PACKAGE_IDS,
      'weekly',
    ]);
    expect(body.packages.map((p: { duration: number }) => p.duration)).toEqual([
      45, 45, 45, 45, 45, 45, 90,
    ]);
    expect(body.packages.map((p: { price: number }) => p.price)).toEqual([
      120, 180, 240, 385, 60, 285, 145,
    ]);
    expect(h.queries.newest).not.toHaveBeenCalledWith('USD');
  });

  it('OM at 60 min divides by 10', async () => {
    const body = (await h.get('/pricing/catalog?country=OM&duration=60')).json();
    expect(body.currency).toBe('OMR');
    const prices = body.packages.map((p: { price: number }) => p.price);
    expect(prices).toEqual([16, 24, 32, 50, 8, 38, 15]);
  });

  it('another country is USD with the stored rate attached', async () => {
    const body = (await h.get('/pricing/catalog?country=EG&duration=45')).json();
    expect(body).toMatchObject({ country: null, currency: 'USD' });
    const prices = body.packages.map((p: { price: number }) => p.price);
    expect(prices).toEqual([30, 45, 60, 97, 15, 72, 37]);
    expect(body.fx).toEqual({
      quote: 'USD',
      rate: 0.25,
      date: hoursAgo(5),
      provider: 'open.er-api.com',
      fallback: false,
      ageHours: null,
    });
    expect(h.fetcher.latest).not.toHaveBeenCalled();
  });
});

describe('GET /pricing/quote', () => {
  it('KW standard, 3 students, 10 %', async () => {
    const res = await h.get('/pricing/quote?tier=standard&country=KW&students=3&discount=10');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      package: 'standard',
      currency: 'KWD',
      price: 18,
      total: 54,
      afterDiscount: 49,
      perLesson: 1.35,
      fx: null,
    });
  });

  it('a free-field discount (12.5 %), as the site allows', async () => {
    const body = (
      await h.get('/pricing/quote?tier=starter&country=SA&students=6&discount=12.5')
    ).json();
    expect(body).toMatchObject({
      total: 720,
      discount: 12.5,
      afterDiscount: 630,
      perLesson: 13.13,
    });
  });

  it('weekly opens on 90 minutes at 145 and is priced at any length it is sold at', async () => {
    const at = async (qs: string) => (await h.get(`/pricing/quote?tier=weekly&country=SA${qs}`)).json();
    expect(await at('')).toMatchObject({ duration: 90, price: 145 });
    expect(await at('&duration=30')).toMatchObject({ duration: 30, price: 45 });
    expect(await at('&duration=60')).toMatchObject({ duration: 60, price: 80 });
  });

  it('custom count in QA', async () => {
    const body = (await h.get('/pricing/quote?count=27&duration=30&country=QA')).json();
    expect(body).toMatchObject({ package: 'custom', lessons: 27, price: 304, currency: 'QAR' });
  });

  it('no country: USD; no stored rate and the API down → the peg, marked fallback', async () => {
    h.queries.newest.mockResolvedValue(null);
    h.fetcher.latest.mockRejectedValueOnce(new Error('down'));
    const body = (await h.get('/pricing/quote?tier=starter')).json();
    expect(body).toMatchObject({ currency: 'USD', price: 32, fx: { provider: 'peg', fallback: true } });
  });
});
