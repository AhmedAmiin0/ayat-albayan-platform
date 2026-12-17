import { describe, expect, it } from 'vitest';
import { linkHoldsPhone, maskBody } from '@/modules/teaching/student-channels/views/phone-link';

describe('a chat link that holds a phone (docs/72 Part 7 item 6)', () => {
  it('a meeting or page link with a long number is no phone', () => {
    for (const url of [
      'https://zoom.us/j/81234567890',
      'https://zoom.us/j/81234567890?pwd=abc',
      'https://quran.com/2/255',
      'https://site.example/orders/123456789',
    ])
      expect(linkHoldsPhone(url)).toBe(false);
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

  it('any long number of a WhatsApp link is a phone', () => {
    expect(linkHoldsPhone('https://wa.me/966501234567')).toBe(true);
    expect(linkHoldsPhone('https://api.whatsapp.com/send?phone=966501234567')).toBe(true);
    expect(linkHoldsPhone('https://wa.me/')).toBe(false);
  });

  it('a number in the host is not read as a path', () => {
    expect(linkHoldsPhone('https://01001234567.example/x')).toBe(false);
  });
});

describe("a message's text as a teacher reads it", () => {
  it('keeps a link without a phone whole, masks the rest', () => {
    const body = 'الحلقة https://zoom.us/j/81234567890 أو اتصل 0100 123 4567';
    expect(maskBody(body)).toBe('الحلقة https://zoom.us/j/81234567890 أو اتصل •••');
  });

  it('masks the number inside a phone link', () => {
    expect(maskBody('كلمني https://wa.me/201001234567')).toBe('كلمني https://wa.me/•••');
  });
});
