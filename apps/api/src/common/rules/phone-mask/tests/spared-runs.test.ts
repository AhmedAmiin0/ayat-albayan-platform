import { describe, expect, it } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';

const stays = (texts: readonly string[]): void => {
  const inWords = texts.map((text) => `قبل ${text} بعد`);
  expect(inWords.map((text) => maskPhones(text))).toEqual(inWords);
};
const hidden = (texts: readonly string[]): void =>
  expect(texts.map((text) => maskPhones(text))).toEqual(texts.map(() => '•••'));

describe('what a teacher still reads: days, times, prices and verses', () => {
  it('spares a day followed by a time, before or after it', () => {
    stays(['2026-12-16 10:30', '10:30 2026-12-16', '16/12/2026 - 10:30', '2026.12.16 (10:30)']);
    stays(['٢٠٢٦/١٢/١٦ ١٠:٣٠', '2026-12-16      10:30', '2026-12-16 10:30 - 11:30']);
  });

  it('spares a Hijri day', () => {
    stays(['1448-06-15', '15/6/1448', '١٤٤٨/٦/١٥', '1448-06-15 10:30']);
  });

  it('spares a day as the Arabic locale writes it, with a direction mark at each slash', () => {
    stays(['16\u200F/12\u200F/2026', '١٦\u200F/١٢\u200F/٢٠٢٦، ١٠:٣٠ ص']);
    stays(['16\u200F/12\u200F/2026 \u200F10:30']);
  });

  it('spares a day, prices or an amount in brackets', () => {
    stays(['(2026-12-16)', '(16/12/2026) 10:30', '(100 200 300)', '(12500.00)']);
  });

  it('spares two days with a dash between', () => {
    stays(['2026-12-16 - 2026-12-20', '16/12/2026-20/12/2026', '2026-12-16-2026-12-20']);
    stays(['2026-12-16 – 2026-12-20', '1/6/1448 - 15/6/1448']);
    hidden(['2026-12-16 2026-12-20', '2026-12-16 - 2026-13-40', '2026-13-40 - 2026-12-16']);
    hidden(['+2026-12-16 - 2026-12-20']);
  });

  it('spares price lists, verse ranges, two decimals', () => {
    stays(['100 200 300', '250/300/350', '1000-1500', '1200 - 1500 - 1800', '1000–1500']);
    stays(['255-286', '2:255-286', '2:255-2:257', '3:190 - 3:200']);
    stays(['12500.00', '123456.50', '٩٩٩٩٩.٩٩']);
  });

  it('spares lists of marks, verses and numbers counted one by one', () => {
    stays(['الدرجات 95/100 - 90/100', '20/20 19/20 18/20', '100/100 95/100', '(2/255) (3/18)']);
    stays(['الجزء 1 2 3 4 5 6 7', 'صفحة 1-2-3-4-5-6-7', '12 13 14 15', 'صفحات 101 102 103']);
    hidden(['010/123 - 456/789', '955/1000 - 95/100', '1 2 3 4 5 6 8', '7 6 5 4 3 2 1']);
    hidden(['01 02 03 04', '1234567', '1234 1235']);
  });

  it('ends a run at the next line of a list and at a count in brackets', () => {
    stays(['الصفحات 582-604\n2- المراجعة', '582-604\n2ـ المراجعة', '582-604\n2. المراجعة']);
    stays(['سورة 78 - 114\n5 م', 'صفحة 102-120 (30 دقيقة)', '582-604\n10 آيات']);
    expect(maskPhones('0100\n123\n4567')).toBe('•••');
    expect(maskPhones('0100 123\n4567')).toBe('•••');
  });

  it('hides a list that is not all round prices, and an amount past six digits', () => {
    hidden(['100 200 305', '0100 200 300', '100 050 200', '+100 200 300', '10000 20000']);
    hidden(['100.200.300', '1234567.50', '012500.00', '12500.000', '1250.00 1500.00']);
  });
});

describe('known gaps of the rule', () => {
  it('a number cut into round groups without a plus or a leading zero passes as prices', () => {
    stays(['500 100 2000']);
    hidden(['+500 100 2000', '0500 100 2000', '(500) 100 2000']);
  });

  it('commas, stars, colons and middle dots between the digits are not caught', () => {
    stays(['050,123,4567', '050*123*4567', '050:123:4567', '050·123·4567']);
  });

  it('the commas of Arabic are not caught either: they cut sums and lists', () => {
    stays([
      '0100\u066C123\u066C4567',
      '0100، 123، 4567',
      '1\u066C500 2\u066C000',
      '1\u066C500\u066C000',
    ]);
  });

  it('a number whose cuts write a harmless list passes as that list', () => {
    stays(['22.45 10.30', '16-12 20-11', '2010-01-23 45', '10/12/2016 100']);
    stays(['12-34 35-67', '98 99 100', '95/100 10/20', '1-2/3-4/5-6/7-8']);
    stays(['9) 117-396', '05/16 286-442', '03 - 10 - 1933']);
    for (const text of ['412-430\n57 صفحة', '12-34\n567 صفحة', '582-604\n5 أم سارة'])
      expect(maskPhones(text)).toBe(text);
  });

  it('four blanks end a number, as they do between two columns', () => {
    stays(['0100    123    4567']);
  });

  it('more than six signs end a number too', () => {
    stays(['0100.......123.......4567', '9912 ------- 3456']);
    hidden(['0100......123......4567', '9912 ------ 3456']);
  });

  it('a text cut inside a number keeps up to six digits of it', () => {
    stays(['050123', '+20 100 1']);
  });

  it('some harmless lists are hidden: pages, two years, a verse range after a slash', () => {
    hidden(['12 15 18 21', '2025-2026', '2/255-286', '582-604 610']);
    hidden(['95 90 85 70', '582-604\n1-20', '50-123 / 45-67', '2/255 36/12', '2025/2026']);
  });

  it('some lines of a homework are hidden: nothing beside the range tells it from a number', () => {
    hidden(['30 (582-604)', '582-604 1-20 10/10', '27-12 142-150', '27/12 25-45', '10- 582-584']);
    hidden(['2 (582-604)', '582 27/12', '1230 1540', '100 + 200 = 300', '16 / 12 / 26 5']);
    hidden(['(1) - 582-584', '142-150 - ×5', '102-120\n-----\n30']);
    expect(maskPhones('102-120 - (30 دقيقة)')).toBe('••• دقيقة)');
  });

  it('a count or an hour is hidden where it might be the end of a number', () => {
    for (const text of ['52-60\n100', '582-604\n23', '142-176 (30', '99-105\n11'])
      expect(maskPhones(`${text} آية`)).toBe('••• آية');
    expect(maskPhones('16/12/26 5 مناسب')).toBe('••• مناسب');
    expect(maskPhones('0501234567\n2- أم سارة')).toBe('•••- أم سارة');
  });

  it('a day in one piece is hidden outside a file name', () => {
    hidden(['20261216']);
  });

  it('prices that are not all round and sums of a million are hidden though harmless', () => {
    hidden(['200 175 150', '1500000', '1.500.000']);
  });
});
