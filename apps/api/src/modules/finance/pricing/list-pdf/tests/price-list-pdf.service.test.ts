import { formatAmount, PRICE_TABLE_V1, priceList, type PriceList, type Quote } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { CONTACT, pdfBody as body, pdfHarness as harness, REQUEST } from './price-list-pdf.fakes';

const OUT = `out/staff-1/${REQUEST}/price-list.pdf`;

function secondOfSecond(list: PriceList): Quote {
  const q = list.groups[1]?.packages[2];
  if (!q) throw new Error('no package 1/2');
  return q;
}

describe('PriceListPdf.create', () => {
  it('prices the current list, renders it and copies it to this request chat file', async () => {
    const h = harness();
    const out = await h.pdf.create({ body: body(10), actorId: 'staff-1' });
    const { clientRequestId: _id, ...choice } = body(10);
    expect(h.list).toHaveBeenCalledWith(choice, await h.current.mock.results[0]?.value);
    expect(h.storage.upload).toHaveBeenCalledWith(
      expect.objectContaining({
        bucket: 'wa-media',
        body: h.bytes,
        contentType: 'application/pdf',
      }),
    );
    expect(h.storage.copy).toHaveBeenCalledWith({
      from: expect.objectContaining({ bucket: 'wa-media' }),
      to: { bucket: 'wa-media', path: OUT },
    });
    expect(h.objects.get(OUT)).toEqual(h.bytes);
    expect(out).toEqual({
      path: OUT,
      url: 'https://files.test/p',
      filename: 'ayat-albayan-prices-qa.pdf',
    });
    expect(h.renderer.close).toHaveBeenCalled();
  });

  it('renders the discounted rows the list priced, struck old prices included', async () => {
    const h = harness();
    await h.pdf.create({ body: body(10), actorId: 'staff-1' });
    const html = h.render.mock.calls[0]?.[0] ?? '';
    const q = secondOfSecond(priceList({ ...body(10), table: PRICE_TABLE_V1 }));
    expect(html).toContain(`<s>${formatAmount(q.total)}</s>`);
    expect(html).toContain(`<b class="now">${formatAmount(q.afterDiscount)}</b>`);
    expect(html).toContain(CONTACT.whatsapp);
  });

  it('without a discount renders no struck price', async () => {
    const h = harness();
    await h.pdf.create({ body: body(0), actorId: 'staff-1' });
    expect(h.render.mock.calls[0]?.[0]).not.toContain('<s>');
  });

  it('a list without a site country is named for USD', async () => {
    const h = harness();
    const { country: _c, ...rest } = body(0);
    const usd = priceList({ ...rest, usdRate: 0.25, table: PRICE_TABLE_V1 });
    h.list.mockResolvedValueOnce({ ...usd, fx: null });
    const out = await h.pdf.create({ body: rest, actorId: 'staff-1' });
    expect(out.filename).toBe('ayat-albayan-prices-usd.pdf');
  });

  it('frees the browser even when the render fails, and caches nothing', async () => {
    const h = harness();
    h.render.mockRejectedValueOnce(new Error('no browser'));
    await expect(h.pdf.create({ body: body(0), actorId: 'staff-1' })).rejects.toThrow('no browser');
    expect(h.renderer.close).toHaveBeenCalled();
    expect(h.storage.upload).not.toHaveBeenCalled();
    expect(h.storage.copy).not.toHaveBeenCalled();
  });

  it('keeps the browser open while another list is still printing', async () => {
    const h = harness();
    let finish: (bytes: typeof h.bytes) => void = () => undefined;
    h.render.mockImplementationOnce(() => new Promise((done) => (finish = done)));
    const slow = h.pdf.create({ body: body(0), actorId: 'staff-1' });
    await h.pdf.create({ body: body(5), actorId: 'staff-1' });
    expect(h.renderer.close).not.toHaveBeenCalled();
    finish(h.bytes);
    await slow;
    expect(h.renderer.close).toHaveBeenCalledTimes(1);
  });
});
