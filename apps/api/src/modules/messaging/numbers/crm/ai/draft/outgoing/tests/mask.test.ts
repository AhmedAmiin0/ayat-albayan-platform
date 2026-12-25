import { describe, expect, it } from 'vitest';
import { maskForProvider } from '@/modules/messaging/numbers/crm/ai/draft/outgoing/mask';

describe('maskForProvider: what a text keeps on its way out', () => {
  it.each([
    ['رقمي 0501234567 شكرا', 'رقمي ••• شكرا'],
    ['رقمي ٠٥٠١٢٣٤٥٦٧', 'رقمي •••'],
    ['call +966 50 123 4567 now', 'call ••• now'],
    ['اتصل 050-123-4567', 'اتصل •••'],
  ])('a phone (%s) becomes a mark', (text, out) => {
    expect(maskForProvider(text)).toBe(out);
  });

  it.each([
    'رقمي 050.123.4567',
    'رقمي ٠٥٠٫١٢٣٫٤٥٦٧',
    'رقمي 050_123_4567',
    'رقمي 0501\u2011234567',
    'رقمي 05\u200f01234567',
    'رقمي 050/1234567',
    'رقمي +966 (50) 123-45-67',
  ])('a phone split by dots, slashes, brackets or marks (%s) leaves no digit', (text) => {
    expect(maskForProvider(text)).not.toMatch(/\p{Nd}/u);
  });

  it('student codes with any separator, bare links and grouped amounts become words', () => {
    expect(maskForProvider('AB1234 و AB 1234 و AB–1234 و AB_1234')).toBe(
      '[code] و [code] و [code] و [code]',
    );
    expect(maskForProvider('t.me/someone و instagram.com/kid و bit.ly/x')).toBe(
      '[link] و [link] و [link]',
    );
    expect(maskForProvider('200 SR و 1500 جنية و price 1,500')).toBe(
      '[amount] و [amount] و price [amount]',
    );
  });

  it('an e-mail, a link and a student code become neutral words', () => {
    expect(maskForProvider('راسلني على parent.one@example.org')).toBe('راسلني على [email]');
    expect(maskForProvider('انظر https://example.org/a?b=1 و www.example.org')).toBe(
      'انظر [link] و [link]',
    );
    expect(maskForProvider('ابني AB-0042 و ab-7')).toBe('ابني [code] و [code]');
  });

  it('a money amount becomes a word, with Arabic or Latin digits, before or after its currency', () => {
    expect(maskForProvider('دفعت 350 ريال')).toBe('دفعت [amount]');
    expect(maskForProvider('دفعت ٣٥٠ ر.س')).toBe('دفعت [amount]');
    expect(maskForProvider('it was $40.50 or 40 USD or SAR 1,200')).toBe(
      'it was [amount] or [amount] or [amount]',
    );
  });

  it('keeps ordinary words and small numbers (ages, counts, days)', () => {
    expect(maskForProvider('عمر ابني 7 سنوات ونريد 3 حلقات')).toBe(
      'عمر ابني 7 سنوات ونريد 3 حلقات',
    );
  });

  it('cuts a long text to 500 characters', () => {
    expect(maskForProvider('ا'.repeat(900))).toHaveLength(500);
  });
});
