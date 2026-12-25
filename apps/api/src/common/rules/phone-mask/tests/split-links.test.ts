import { describe, expect, it } from 'vitest';
import { maskBody } from '@/common/rules/phone-mask';

describe('a number that begins in a chat link and goes on in the text', () => {
  it.each([
    ['https://wa.me/+447911 123456', 'https://wa.me/•••'],
    ['https://wa.me/447911 123456 أم سارة', 'https://wa.me/••• أم سارة'],
    ['كلمني https://wa.me/9689123 4567', 'كلمني https://wa.me/•••'],
    ['https://wa.me/+96899 12 34 56', 'https://wa.me/•••'],
    ['https://wa.me/966501\n234567', 'https://wa.me/•••'],
    ['https://wa.me/447911\n123456\n10:30', 'https://wa.me/•••\n10:30'],
    ['https://wa.me/+96899-123 456', 'https://wa.me/•••'],
    ['https://wa.me/%2B96899 123456', 'https://wa.me/•••'],
    ['https://wa.me/96650123 4567', 'https://wa.me/•••'],
    ['https://wa.me/٩٦٨٩٩ ١٢٣٤٥٦', 'https://wa.me/•••'],
    ['http://www.wa.me/96899) 123456', 'http://www.wa.me/•••'],
    ['https://api.whatsapp.com/send?phone=96899 123456', 'https://api.whatsapp.com/send?phone=•••'],
    [
      'https://web.whatsapp.com/send/?text=hi&phone=+96899%20123 456',
      'https://web.whatsapp.com/send/?text=hi&phone=•••',
    ],
    ['https://t.me/+96899 123456', 'https://t.me/•••'],
    [
      'https://wa.me/96899 123456 أو https://wa.me/96898 123456',
      'https://wa.me/••• أو https://wa.me/•••',
    ],
  ])('%j reads %j', (text, read) => {
    expect(maskBody(text)).toBe(read);
    expect(maskBody(read)).toBe(read);
  });

  it('a link that holds a whole number leaves the text behind it alone', () => {
    expect(maskBody('https://wa.me/966501234567 10/10')).toBe('https://wa.me/••• 10/10');
    expect(maskBody('https://wa.me/96891234567 10/10')).toBe('https://wa.me/••• 10/10');
    expect(maskBody('https://wa.me/966501234567 582 صفحة')).toBe('https://wa.me/••• 582 صفحة');
  });

  it('any other link and the text behind it stay as they are', () => {
    for (const text of [
      'https://quran.com/2/255 10/10',
      'https://site.example/orders/1234567 10/10',
      'https://chat.whatsapp.com/AbCd1234 582',
      'https://wa.me/message/ABCDE12345 10/10',
      'https://wa.me/447911 شكرا 123456',
      'https://wa.me/447911?text=1 123456',
      'https://t.me/quran/12345 10/10',
      'https://wa.me/447911',
      'https://wa.me/%2B447911 شكرا',
    ])
      expect(maskBody(text)).toBe(text);
  });
});
