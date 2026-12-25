import { describe, expect, it } from 'vitest';
import { linkHoldsPhone, maskBody } from '@/common/rules/phone-mask';

describe('a chat link that holds a phone (docs/72 Part 7 item 6)', () => {
  it('a meeting link, a short id, a date or a uuid is no phone', () => {
    for (const url of [
      'https://zoom.us/j/81234567890',
      'https://us02web.zoom.us/j/81234567890?pwd=abc',
      'https://quran.com/2/255',
      'https://site.example/orders/1234567',
      'https://news.example/2026/12/16/lesson',
      'https://site.example/f/0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b',
    ])
      expect(linkHoldsPhone(url)).toBe(false);
  });

  it('a phone-length number anywhere in the link is a phone, however it is cut', () => {
    for (const url of [
      'https://pay.example/?phone=966501234567',
      'https://x.com/+966/50/123/4567',
      'https://x.com/page#966501234567',
      'https://x.com/?n=966%2B50%2B123%2B4567',
      'https://x.com/?n=966+50+123+4567',
      'https://x.com/966%2050%20123%204567',
      'https://x.com/966.50.123.4567',
      'https://zoom.us/j/81234567890?tel=966501234567',
    ])
      expect(linkHoldsPhone(url)).toBe(true);
  });

  it('a + or leading-0 number in the path or the query is a phone', () => {
    for (const url of [
      'https://site.example/u/01001234567',
      'https://site.example/call?n=%2B201001234567',
      'https://site.example/call?n=+201001234567&x=1',
      'https://site.example/a/b/0100-123-4567',
    ])
      expect(linkHoldsPhone(url)).toBe(true);
  });

  it('a uuid with eight digits in a row is no phone; a number beside it still is', () => {
    const uuid = '12345678-1234-4123-8123-123456789012';
    expect(linkHoldsPhone(`https://site.example/f/${uuid}`)).toBe(false);
    expect(linkHoldsPhone('https://site.example/f/12345678-9ABC-4DEF-8123-4567890ABCDE')).toBe(
      false,
    );
    expect(linkHoldsPhone(`https://site.example/f/${uuid}?tel=966501234567`)).toBe(true);
    expect(linkHoldsPhone(`https://site.example/f/${uuid}-966501234567`)).toBe(true);
    expect(linkHoldsPhone(`https://site.example/1234/${uuid}/5678`)).toBe(false);
  });

  it('counts from eight digits, so an order number of seven keeps its link', () => {
    expect(linkHoldsPhone('https://site.example/orders/123-4567')).toBe(false);
    expect(linkHoldsPhone('https://site.example/orders/123-45678')).toBe(true);
  });

  it('any long number of a WhatsApp link is a phone', () => {
    expect(linkHoldsPhone('https://wa.me/966501234567')).toBe(true);
    expect(linkHoldsPhone('https://api.whatsapp.com/send?phone=966501234567')).toBe(true);
    expect(linkHoldsPhone('https://wa.me/')).toBe(false);
  });

  it('only a meeting id is spared: not another host, another path or a longer number', () => {
    for (const url of [
      'https://site.example/j/81234567890',
      'https://zoom.us.example/j/81234567890',
      'https://zoom.us/rec/j/81234567890',
      'https://zoom.us/j/812345678901',
    ])
      expect(linkHoldsPhone(url)).toBe(true);
  });

  it('reads a broken escape and an address that does not parse as they stand', () => {
    expect(linkHoldsPhone('https://x.com/%FF/966501234567')).toBe(true);
    expect(linkHoldsPhone('https://x.com/%99%991234567')).toBe(true);
    expect(linkHoldsPhone('0100%20123%204567')).toBe(true);
    expect(linkHoldsPhone('quran')).toBe(false);
  });

  it('reads the host and the name before it, and an escape that is itself escaped', () => {
    for (const url of [
      'https://01001234567.example.com/x',
      'https://01001234567',
      'https://201001234567@x.com/a',
      'https://201001234567@zoom.us/j/81234567890',
      'https://x.com/0100%252B1234567',
      'https://x.com/0100%25252B1234567',
    ])
      expect(linkHoldsPhone(url)).toBe(true);
    expect(linkHoldsPhone('https://1000-hadith.example/16')).toBe(false);
  });
});

describe("a message's text as a teacher reads it", () => {
  it('keeps a link without a phone whole, masks the rest', () => {
    const body = 'الحلقة https://zoom.us/j/81234567890 أو اتصل 0100 123 4567';
    expect(maskBody(body)).toBe('الحلقة https://zoom.us/j/81234567890 أو اتصل •••');
  });

  it('keeps the order number of a link, masks the same number typed as text', () => {
    expect(maskBody('https://site.example/orders/1234567 رقم 1234567')).toBe(
      'https://site.example/orders/1234567 رقم •••',
    );
  });

  it('masks the number inside a phone link', () => {
    expect(maskBody('كلمني https://wa.me/201001234567')).toBe('كلمني https://wa.me/•••');
    expect(maskBody('ادفع https://pay.example/?phone=966501234567')).toBe(
      'ادفع https://pay.example/?phone=•••',
    );
    expect(maskBody('https://x.com/+966/50/123/4567')).toBe('https://x.com/•••');
  });

  it('leaves no digit group of a number cut by an encoded plus or space', () => {
    for (const body of [
      'https://x.com/?n=966%2B50%2B123%2B4567',
      'https://x.com/966%2050%20123%204567',
    ])
      expect(maskBody(body)).not.toMatch(/4567|123/u);
  });

  it('keeps a percent sign as it was typed', () => {
    for (const body of ['أتمّت 100%50 آية', 'خصم 100%20 يوم', 'نجحت 100% 50 آية'])
      expect(maskBody(body)).toBe(body);
    expect(maskBody('خصم 100%20 يوم، رقمي 0100 123 4567')).toBe('خصم 100%20 يوم، رقمي •••');
    expect(maskBody('0100%20123%204567')).toBe('•••');
  });
});
