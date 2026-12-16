import { describe, expect, it } from 'vitest';
import { hasPhone, maskPhones } from '@/modules/teaching/student-channels/views/phone-mask';

describe('a teacher never reads a phone number (docs/72 Part 7 item 6)', () => {
  it('masks an E.164 number and a local one, spaced or dashed', () => {
    expect(maskPhones('+201001234567.pdf')).toBe('•••.pdf');
    expect(maskPhones('اتصل 0100 123 4567 مساء')).toBe('اتصل ••• مساء');
    expect(maskPhones('966-50-123-4567')).toBe('•••');
  });

  it('masks Arabic-Indic and Persian digits too', () => {
    expect(maskPhones('رقم ٠١٠٠١٢٣٤٥٦٧')).toBe('رقم •••');
    expect(maskPhones('۰۹۱۲۳۴۵۶۷۸۹')).toBe('•••');
  });

  it('leaves short numbers, a date and a page number as they are', () => {
    expect(maskPhones('سورة 2 آية 255')).toBe('سورة 2 آية 255');
    expect(maskPhones('2026-12-16')).toBe('2026-12-16');
    expect(maskPhones('درس 1234567')).toBe('درس 1234567');
    expect(maskPhones('')).toBe('');
  });

  it('tells whether a text holds a phone-like run', () => {
    expect([hasPhone('https://wa.me/966501234567'), hasPhone('https://quran.com/2/255')]).toEqual([
      true,
      false,
    ]);
  });
});
