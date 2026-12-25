import { describe, expect, it } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';
import { cutsOf } from './phone-texts';

const digitsLeft = (texts: readonly string[]): string[] =>
  texts.map((text) => maskPhones(text)).filter((read) => /\p{Nd}/u.test(read));

describe('a number cut by a new line or a bracket, with a word behind it', () => {
  it.each([
    ['رقمي 99123\n456 - أم سارة', 'رقمي ••• - أم سارة'],
    ['رقمي 99123 (456 أم سارة)', 'رقمي ••• أم سارة)'],
    ['الرقم 991234\n56 أم سارة', 'الرقم ••• أم سارة'],
    ['0501234\n567 - أم سارة', '••• - أم سارة'],
    ['050123456\n7 أم سارة', '••• أم سارة'],
    ['+966 50 123 45\n67 أم سارة', '••• أم سارة'],
    ['12-34\n567 أم سارة', '••• أم سارة'],
    ['2010-01-23 45\n67 أم سارة', '••• أم سارة'],
    ['0501234567 (8 أم سارة', '••• أم سارة'],
    ['0501234567(8 أم سارة)', '••• أم سارة)'],
    ['0100 123 456 (78 أم سارة)', '••• أم سارة)'],
    ['460-462 97 آية', '••• آية'],
    ['07.13(906 آية', '••• آية'],
    ['05-27 (476 آيات', '••• آيات'],
    ['22/05/42 17 أم سارة', '••• أم سارة'],
    ['22/05/42\n17- أم سارة', '•••- أم سارة'],
  ])('%j reads %j', (text, read) => {
    expect(maskPhones(text)).toBe(read);
  });

  it.each(['طالب جديد', 'درس السبت', 'يوم السبت', 'مساء', 'آية', 'حصص خصوصية', 'دقائق وأتصل'])(
    'no digit is left in front of «%s», which may well follow a number',
    (word) => {
      for (const cut of ['050 123 45 67', '99123 45\n67', '99 123 (45', '99123\n45', '9912 3456'])
        expect(maskPhones(`${cut} ${word}`)).toBe(`••• ${word}`);
    },
  );

  it('a count of minutes or an hour stays behind a local number that is complete', () => {
    expect(maskPhones('0100 123 4567 (10 دقائق)')).toBe('••• (10 دقائق)');
    expect(maskPhones('0501234567 (10 دقائق) غدا')).toBe('••• (10 دقائق) غدا');
    expect(maskPhones('٠٥٠١٢٣٤٥٦٧ (١٠ دقائق)')).toBe('••• (١٠ دقائق)');
    expect(maskPhones('0501234567 5 م')).toBe('••• 5 م');
    expect(maskPhones('0501234567 (13 م)')).toBe('••• م)');
    expect(maskPhones('0501234567 (10 أم سارة)')).toBe('••• أم سارة)');
    expect(maskPhones('0601234567 (10 دقائق)')).toBe('••• دقائق)');
    expect(maskPhones('99 0501234567 (10 دقائق)')).toBe('••• دقائق)');
    expect(maskPhones('0501234567 89 (10 دقائق)')).toBe('••• دقائق)');
    expect(maskPhones('0501234567 دقائق')).toBe('••• دقائق');
  });

  it.each(['1234567', '5551234', '12345678', '99123456', '50123456', '501234567', '991234567'])(
    'no cut of %s into twos, threes and fours leaves a digit',
    (number) => {
      const texts = cutsOf(number).flatMap((cut) => [`رقمي ${cut} أم سارة`, `${cut} - سارة`]);
      expect(texts.length).toBeGreaterThan(100);
      expect(digitsLeft(texts)).toEqual([]);
    },
  );

  it.each(['1234567', '5551234', '12345678', '99123456', '10123456', '501234567'])(
    'no cut of %s above or below a day, or beside it, leaves a digit',
    (number) => {
      const texts = cutsOf(number).flatMap((cut) => [
        ...[`16/12/2026\n${cut} أم سارة`, `${cut}\n16/12/2026`],
        ...[`16/12/2026 ${cut} أم سارة`, `${cut} 16/12/2026`],
      ]);
      const read = texts.map((text) => maskPhones(text).replace('16/12/2026', ''));
      expect(read.filter((text) => /\d/u.test(text))).toEqual([]);
    },
  );

  it.each(['0501234567', '96599123456', '966501234567', '20100123456789'])(
    'no cut of %s by one sign, or by it and a new line, leaves a digit',
    (number) => {
      const texts = ['- ', '.\n', '/\n', ' (', ')\n'].flatMap((signs) =>
        cutsOf(number, signs).map((cut) => `رقمي ${cut} أم سارة`),
      );
      expect(texts.length).toBeGreaterThan(100);
      expect(digitsLeft(texts)).toEqual([]);
    },
  );
});

describe('a number with more than three signs in one gap', () => {
  it.each([
    ...['(07911) - 123456', '(01632) - 960123', '(9912) - 3456', '(050) - (123) - (4567)'],
    ...['(+966) - (50) - (123) - (4567)', '07911 - (123456)', '(07911) / 123456', '(9912) -\n3456'],
    ...[
      '0501....234567',
      '050----123----4567',
      '9912 _ _ 3456',
      '9912 ----> 3456',
      '9912 - - - 3456',
    ],
    ...['9912 🇴🇲🇴🇲 3456', '0501 👨‍👩‍👧‍👦 234567', '9912\u200F \u200F-\u200F-\u200F-\u200F-\u200F 3456'],
  ])('%s is hidden whole', (number) => {
    expect(maskPhones(`رقمي ${number} الآن`)).toBe('رقمي ••• الآن');
  });
});

describe('the signs that cut a number', () => {
  const LEFT_OUT = [',', '\u060C', '\u066C', '*', ':', '\u00B7'];
  const every = Array.from({ length: 0x1_fb_00 }, (_, code) => String.fromCodePoint(code)).filter(
    (sign) => /[\p{P}\p{S}\p{Z}\p{Cc}]/u.test(sign) && !LEFT_OUT.includes(sign),
  );

  it('are all signs that are neither a letter nor a digit, but for the six left out', () => {
    expect(every.length).toBeGreaterThan(5_000);
    const cut = every.map((sign) => `رقمي 0100${sign}123${sign}4567 الآن`);
    expect(cut.filter((text) => maskPhones(text) !== 'رقمي ••• الآن')).toEqual([]);
  });

  it.each([
    ...['0100;123;4567', '0100#123#4567', '0100"123"4567', '0100…123…4567', '0100 & 123 & 4567'],
    ...['0100<123>4567', '0100!123!4567', '0100→123→4567', '0100／123／4567', '0100❤️123❤️4567'],
    ...['0100؟123؟4567', '0100٫123٫4567', '0100%123%4567', '0100👍🏽123👍🏽4567', '0100][123][4567'],
  ])('%s is hidden whole', (number) => {
    expect(maskPhones(`رقمي ${number} الآن`)).toBe('رقمي ••• الآن');
  });

  it('a hidden number keeps the bracket that was opened before it', () => {
    expect(maskPhones('[0100][123][4567]')).toBe('[•••]');
  });
});
