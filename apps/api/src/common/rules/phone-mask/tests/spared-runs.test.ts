import { describe, expect, it } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';

const stays = (texts: readonly string[]): void => {
  for (const text of texts) expect(maskPhones(`قبل ${text} بعد`)).toBe(`قبل ${text} بعد`);
};
const hidden = (texts: readonly string[]): void => {
  for (const text of texts) expect(maskPhones(text)).toBe('•••');
};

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
    hidden(['2026-12-16 - 2026-12-20 - 2026-12-24', '+2026-12-16 - 2026-12-20']);
  });

  it('spares price lists, verse ranges, two decimals', () => {
    stays(['100 200 300', '250/300/350', '1000-1500', '1200 - 1500 - 1800', '1000–1500']);
    stays(['255-286', '2:255-286', '2:255-2:257', '3:190 - 3:200']);
    stays(['12500.00', '123456.50', '٩٩٩٩٩.٩٩']);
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

  it('a text cut inside a number keeps up to six digits of it', () => {
    stays(['050123', '+20 100 1']);
  });

  it('page lists, two years and a verse range after a slash are hidden though harmless', () => {
    hidden(['12 13 14 15', '2025-2026', '2/255-286']);
  });
});
