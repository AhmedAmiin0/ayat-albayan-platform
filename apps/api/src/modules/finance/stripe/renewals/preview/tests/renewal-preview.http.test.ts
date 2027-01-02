import { renewalProblemSchema, renewalVerdictSchema } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { priceVerdict, verdictOf } from '@/modules/finance/stripe/renewals/plan';
import { previewApp } from '@/modules/finance/stripe/renewals/preview/preview-app.fakes';
import {
  endedOn,
  omani,
  packageId,
  SAUDI,
  soldAt,
} from '@/modules/finance/stripe/renewals/preview/preview.fakes';

vi.mock('@/modules/finance/stripe/renewals/plan', () => ({
  verdictOf: vi.fn(),
  priceVerdict: vi.fn(),
}));

describe('GET /admin/package-renewals/preview: whom the renewal would have reached', () => {
  let t: Awaited<ReturnType<typeof previewApp>>;
  beforeAll(async () => {
    t = await previewApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('API_PUBLIC_URL', 'https://api.example.test');
    t.templates.ready.mockResolvedValue([]);
    t.quotes.of.mockResolvedValue(SAUDI);
    vi.mocked(verdictOf).mockReturnValue('send');
    vi.mocked(priceVerdict).mockReturnValue('send');
    t.packages(soldAt(28));
  });

  const rows = async () => (await t.get()).json().rows;

  it('is for who manages the notifications: sales, teachers and families are refused', async () => {
    for (const asker of ['sales', 'teacher', 'guardian'] as const)
      expect([asker, (await t.get(asker)).statusCode]).toEqual([asker, 403]);
    expect(t.finished.lately).not.toHaveBeenCalled();
    expect((await t.get()).statusCode).toBe(200);
  });

  it('a package that would get the message: both prices and the text with a sample address', async () => {
    expect((await t.get()).json()).toEqual({
      problems: [],
      rows: [
        {
          subscription_id: packageId(28),
          student: { id: soldAt(28).student.id, name: 'طالبة تجريبية 28' },
          ended_at: endedOn(28),
          verdict: 'send',
          last_price: 145,
          last_currency: 'SAR',
          amount: 145,
          currency: 'SAR',
          original: null,
          text: 'انتهت باقة طالبة تجريبية 28: https://api.example.test/pay/xxxxxxxx',
        },
      ],
    });
  });

  it('reads at most 50 packages of the last 30 days, and the newest stays first', async () => {
    t.packages(soldAt(28), soldAt(20), soldAt(4));
    const names = (await rows()).map((r: { ended_at: string }) => r.ended_at);
    expect(names).toEqual([endedOn(28), endedOn(20), endedOn(4)]);
    const asked = t.finished.lately.mock.calls[0]?.[0];
    expect(asked?.most).toBe(50);
    const days = (Date.now() - Date.parse(asked?.since ?? '')) / 86_400_000;
    expect(days).toBeCloseTo(30, 2);
  });

  const SILENT = renewalVerdictSchema.exclude(['send', 'price', 'not_ready']).options;
  it.each(SILENT)('«%s» is told as it is, and no price is asked for it', async (verdict) => {
    vi.mocked(verdictOf).mockReturnValue(verdict);
    expect(await rows()).toEqual([
      expect.objectContaining({ verdict, last_price: 145, amount: null, text: null }),
    ]);
    expect(t.quotes.of).not.toHaveBeenCalled();
  });

  it('another price today: the assistant’s, with the new price and no message', async () => {
    vi.mocked(priceVerdict).mockReturnValue('price');
    t.quotes.of.mockResolvedValue({ ...SAUDI, afterDiscount: 160 });
    const line = { verdict: 'price', last_price: 145, amount: 160, currency: 'SAR', text: null };
    expect(await rows()).toEqual([expect.objectContaining(line)]);
  });

  it('a package that is no longer sold has no new price', async () => {
    vi.mocked(priceVerdict).mockReturnValue('price');
    t.quotes.of.mockResolvedValue(null);
    expect(await rows()).toEqual([
      expect.objectContaining({ verdict: 'price', amount: null, currency: null, text: null }),
    ]);
    expect(priceVerdict).toHaveBeenCalledWith(soldAt(28), null);
  });

  it('a price that cannot be read now is not ready, and the other packages still answer', async () => {
    t.packages(soldAt(28), soldAt(20));
    t.quotes.of.mockRejectedValueOnce(new Error('fx_unavailable'));
    const told = (await rows()).map((r: { verdict: string; amount: number | null }) => [
      r.verdict,
      r.amount,
    ]);
    expect(told).toEqual([
      ['not_ready', null],
      ['send', 145],
    ]);
  });

  it('Oman: last and new price in the family’s own currency, beside what the card charges', async () => {
    const quote = omani();
    t.packages(soldAt(28, quote));
    t.quotes.of.mockResolvedValue(quote);
    const own = { amount: quote.converted_from?.quote.afterDiscount, currency: 'OMR' };
    expect(await rows()).toEqual([
      expect.objectContaining({
        ...{ last_price: own.amount, last_currency: 'OMR' },
        ...{ amount: quote.afterDiscount, currency: 'SAR', original: own },
      }),
    ]);
  });

  it('a package whose facts cannot be read is left out', async () => {
    t.finished.lately.mockResolvedValue([{ subscription_id: packageId(1), ended_at: endedOn(1) }]);
    expect(await rows()).toEqual([]);
  });

  it.each(renewalProblemSchema.options)('tells what stands in the way: %s', async (problem) => {
    t.templates.ready.mockResolvedValue([problem]);
    const body = (await t.get()).json();
    expect(body.problems).toEqual([problem]);
    expect(body.rows).toHaveLength(1);
  });

  it('calls no write', async () => {
    await t.get();
    for (const write of t.writes) expect(write).not.toHaveBeenCalled();
  });
});
