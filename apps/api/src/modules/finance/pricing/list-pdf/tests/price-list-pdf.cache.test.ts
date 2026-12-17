import { priceList, PRICE_TABLE_V1 } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { aPriceListRow } from '@/modules/finance/price-lists/testing';
import { pdfBody as body, pdfHarness as harness, REQUEST } from './price-list-pdf.fakes';

const FX = { quote: 'USD', rate: 0.25, provider: 'p', fallback: false, ageHours: null } as const;
const OTHER = '9a1d3c5e-7f2b-4a6c-8e0d-1b3f5a7c9e2d';
const usdOn = (date: string) => ({
  ...priceList({ students: 1, discount: 0, usdRate: 0.25, table: PRICE_TABLE_V1 }),
  fx: { ...FX, date },
});
const cached = (paths: string[]) => paths.filter((p) => p.startsWith('price-lists/cache/'));

describe('PriceListPdf.create: one cached PDF per price list and choice (docs/71 Part 4)', () => {
  it('a repeat of the same choice copies the cached PDF and does not render again', async () => {
    const h = harness();
    const first = await h.pdf.create({ body: body(10), actorId: 'staff-1' });
    const again = { ...body(10), clientRequestId: OTHER };
    const second = await h.pdf.create({ body: again, actorId: 'staff-2' });
    expect(h.render).toHaveBeenCalledTimes(1);
    expect(h.storage.upload).toHaveBeenCalledTimes(1);
    expect(cached([...h.objects.keys()])).toEqual([
      expect.stringMatching(/^price-lists\/cache\/[0-9a-f]{64}\.pdf$/),
    ]);
    expect(first.path).toBe(`out/staff-1/${REQUEST}/price-list.pdf`);
    expect(second.path).toBe(`out/staff-2/${OTHER}/price-list.pdf`);
    expect(h.objects.get(second.path)).toEqual(h.bytes);
  });

  it('a newly published price list renders again', async () => {
    const h = harness();
    await h.pdf.create({ body: body(10), actorId: 'staff-1' });
    h.current.mockResolvedValueOnce(aPriceListRow().withId('list-v2').build());
    await h.pdf.create({ body: body(10), actorId: 'staff-1' });
    expect(h.render).toHaveBeenCalledTimes(2);
    expect(cached([...h.objects.keys()])).toHaveLength(2);
  });

  it('a USD list on another FX date renders again; the same date does not', async () => {
    const h = harness();
    const { country: _c, ...usd } = body(0);
    h.list.mockResolvedValueOnce(usdOn('2026-12-01T00:00:00.000Z'));
    h.list.mockResolvedValueOnce(usdOn('2026-12-01T00:00:00.000Z'));
    h.list.mockResolvedValueOnce(usdOn('2026-12-02T00:00:00.000Z'));
    const once = () => h.pdf.create({ body: usd, actorId: 'staff-1' });
    await once();
    await once();
    await once();
    expect(h.render).toHaveBeenCalledTimes(2);
  });

  it('a changed footer contact renders again', async () => {
    const h = harness();
    await h.pdf.create({ body: body(0), actorId: 'staff-1' });
    h.contact.mockResolvedValueOnce({ whatsapp: '+111 11 111 1111', site: 'example.test' });
    await h.pdf.create({ body: body(0), actorId: 'staff-1' });
    expect(h.render).toHaveBeenCalledTimes(2);
  });
});
