import { describe, expect, it } from 'vitest';
import { hasPhone, maskPhones } from '@/modules/teaching/student-channels/views/phone-mask';

describe('a teacher never reads a phone number (docs/72 Part 7 item 6)', () => {
  it('masks an E.164 number and a local one, spaced or dashed', () => {
    expect(maskPhones('+201001234567.pdf')).toBe('•••.pdf');
    expect(maskPhones('اتصل 0100 123 4567 مساء')).toBe('اتصل ••• مساء');
    expect(maskPhones('966-50-123-4567')).toBe('•••');
  });

  it('masks a number cut by up to three separators of any kind', () => {
    expect(maskPhones('0100_123_4567.pdf')).toBe('•••.pdf');
    expect(maskPhones('رقمي 0100 - 123 - 4567')).toBe('رقمي •••');
    expect(maskPhones('+2010/0123/4567')).toBe('•••');
    expect(maskPhones('(010) 1234-5678')).toBe('•••');
    expect(maskPhones('+20  100 123 4567')).toBe('•••');
    expect(maskPhones('٠١٠٠ - ١٢٣ - ٤٥٦٧')).toBe('•••');
  });

  it('masks Arabic-Indic and Persian digits too', () => {
    expect(maskPhones('رقم ٠١٠٠١٢٣٤٥٦٧')).toBe('رقم •••');
    expect(maskPhones('۰۹۱۲۳۴۵۶۷۸۹')).toBe('•••');
  });

  it('leaves short numbers, a date and a page number as they are', () => {
    expect(maskPhones('سورة 2 آية 255')).toBe('سورة 2 آية 255');
    for (const day of ['2026-12-16', '16/12/2026', '2026.12.16', '٢٠٢٦/١٢/١٦'])
      expect(maskPhones(`موعد ${day}`)).toBe(`موعد ${day}`);
    expect(maskPhones('درس 1234567')).toBe('درس 1234567');
    expect(maskPhones('')).toBe('');
  });

  it('keeps only a real calendar day; a number shaped like one is masked', () => {
    for (const day of ['1999-01-31', '31-12-2026', '12/31/2026', '2100.1.1', '1/1/1900'])
      expect(maskPhones(day)).toBe(day);
    for (const fake of ['رقمي 91-23-4567', '9123-45-67', '50-12-3456', '2026-13-40', '00/00/2026'])
      expect(maskPhones(fake)).toContain('•••');
    expect(maskPhones('٩١-٢٣-٤٥٦٧')).toBe('•••');
  });

  it('tells whether a text holds a phone-like run', () => {
    expect([hasPhone('https://wa.me/966501234567'), hasPhone('https://quran.com/2/255')]).toEqual([
      true,
      false,
    ]);
  });
});
