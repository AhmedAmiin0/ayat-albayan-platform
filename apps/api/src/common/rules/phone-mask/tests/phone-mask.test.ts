import { describe, expect, it } from 'vitest';
import { hasPhone, isPhoneOnly, maskPhones } from '@/common/rules/phone-mask';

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
    expect(maskPhones('درس 123456')).toBe('درس 123456');
    expect(maskPhones('')).toBe('');
  });

  it('keeps only a real calendar day; a number shaped like one is masked', () => {
    for (const day of ['1999-01-31', '31-12-2026', '12/31/2026', '2100.1.1', '1/1/1900'])
      expect(maskPhones(day)).toBe(day);
    for (const fake of ['رقمي 91-23-4567', '9123-45-67', '50-12-3456', '2026-13-40', '00/00/2026'])
      expect(maskPhones(fake)).toContain('•••');
    expect(maskPhones('٩١-٢٣-٤٥٦٧')).toBe('•••');
  });

  it('masks from seven digits, however short the groups', () => {
    expect(maskPhones('درس 1234567')).toBe('درس •••');
    expect(maskPhones('123-4567')).toBe('•••');
    expect(maskPhones('1234.5.6')).toBe('1234.5.6');
  });

  it('masks digits of any script', () => {
    expect(maskPhones('०१००१२३४५६७')).toBe('•••');
    expect(maskPhones('０１００ １２３ ４５６７')).toBe('•••');
  });

  it('masks through invisible marks and the no-break hyphen', () => {
    for (const number of [
      '0100\u200F123\u200F4567',
      '0100\u00AD123\u20604567',
      '0100\u061C123\uFEFF4567',
      '0100\u2011123\u20114567',
      '0100\u2013123\u22124567',
      '0100\u200E \u200E-\u200E 123\u20694567',
    ])
      expect(maskPhones(`رقمي ${number} الآن`)).toBe('رقمي ••• الآن');
    expect(maskPhones('\u202A+20 100 123 4567\u202C')).toBe('\u202A•••\u202C');
  });

  it.each([
    ...['0100|123|4567', '0100~123~4567', "0100'123'4567", '0100’123’4567', '0100=123=4567'],
    ...['0100\uFF0D123\uFF0D4567', '0100\uFE63123\uFE634567', '0100\u2043123\u20434567'],
    ...['0100\u0640123\u06404567', '0100\uFE0F123\uFE0F4567', '0100\u2800123\u28004567'],
    ...['0100•123•4567', '0100\\123\\4567', '0100  -  123  -  4567', '0100   -   123 4567'],
    ...['0100\u180E123\u034F4567', '0️⃣1️⃣0️⃣0️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣'],
  ])('masks %j, however it is cut', (number) => {
    expect(maskPhones(`رقمي ${number} الآن`)).toBe('رقمي ••• الآن');
  });

  it('a mask joins no numbers: masking twice changes nothing', () => {
    for (const text of ['1234•01001234567•5678 ', '12345(•••)67890', '1234 ••• 5678', '123•••4567'])
      expect(maskPhones(maskPhones(text))).toBe(maskPhones(text));
    expect(maskPhones('12345(•••)67890')).toBe('12345(•••)67890');
  });

  it('a run ends after more than three separators in a row', () => {
    expect(maskPhones('123   4567')).toBe('•••');
    expect(maskPhones('123    4567')).toBe('123    4567');
  });

  it('a number beside a spared day or time is masked', () => {
    expect(maskPhones('10:30 0100 123 4567')).toBe('10:30 •••');
    expect(maskPhones('01001234567 10:30')).toBe('••• 10:30');
    expect(maskPhones('2026-12-16 10:30 0100 123 4567')).toBe('2026-12-16 10:30 •••');
    expect(maskPhones('2026-12-16، 0100 123 4567')).toBe('2026-12-16، •••');
    expect(maskPhones('2026-12-16 0100 123 4567')).toBe('•••');
    expect(maskPhones('0100 123 4567 2026-12-16')).toBe('•••');
    expect(maskPhones('12:34567890')).toBe('12:•••');
    expect(maskPhones('91-23-4567 10:30')).toBe('••• 10:30');
  });

  it('takes the closing bracket of a hidden one with it, and leaves any other', () => {
    expect(maskPhones('رقمي (0100 123 4567) الآن')).toBe('رقمي ••• الآن');
    expect(maskPhones('الجزء 30 (78-114)')).toBe('الجزء •••');
    expect(maskPhones('(رقمي 0100 123 4567)')).toBe('(رقمي •••)');
    expect(maskPhones('(رقمي (010) 1234567)')).toBe('(رقمي •••)');
    expect(maskPhones('0100 123 4567 (10 دقائق)')).toBe('••• (10 دقائق)');
  });

  it('tells whether a text holds a phone-like run', () => {
    expect([hasPhone('https://wa.me/966501234567'), hasPhone('https://quran.com/2/255')]).toEqual([
      true,
      false,
    ]);
    expect([hasPhone('123 4567'), hasPhone('2026-12-16'), hasPhone('10:30')]).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('tells a text that is nothing but a number, also wrapped in direction marks', () => {
    for (const only of [
      '+201001234567',
      ' 0100 123 4567 ',
      '٠١٠٠١٢٣٤٥٦٧',
      '\u202A+20 100 123 4567\u202C',
      '\u200F 0100 123 4567',
    ])
      expect(isPhoneOnly(only)).toBe(true);
    for (const more of ['أم ريم 0100 123 4567', 'أم ريم', '2026-12-16', '123456', ''])
      expect(isPhoneOnly(more)).toBe(false);
  });

  it('reads a long text in one pass, whatever it repeats', () => {
    const started = performance.now();
    for (const part of ['1', '1 ', '1\uFEFF', '\uFEFF', '\u200F ', '16/12/', '1/1/2010-', '('])
      maskPhones(`1${part.repeat(40_000 / part.length)}`);
    expect(performance.now() - started).toBeLessThan(2_000);
  });
});
