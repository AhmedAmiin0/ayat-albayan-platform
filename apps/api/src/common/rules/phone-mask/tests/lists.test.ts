import { describe, expect, it } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';
import { hidden, stays } from './phone-texts';

describe('lesson hours written with a dot', () => {
  it('stay as a range or a list', () => {
    stays(['الحلقة من 10.30-11.30', 'الحلقة 10.30 - 11.00 صباحا', 'موعدنا 12.30 - 1.30']);
    stays(['السبت 10.30-11.30 والأحد 4.30-5.30', '١٠.٣٠-١١.٣٠', '4.00 - 4.30 - 5.00 - 5.30']);
    stays(['10.30 11.30', '10.30\n11.30', '16.45 / 17.30', '10.37 → 11.42']);
  });

  it('stay behind a day, whole or without its year', () => {
    stays(['الحلقة 27/12 10.30', 'يوم 27-12 الساعة 10.30-11.30', '16/12/2026 10.30 - 11.30']);
    stays(['27/12 - 10.30', '27/12 (10.30)', '27/12 5.30-6.30', '25-12-2026 10.30-11.30']);
    stays(['27/12 10-11', '27-12 10-11', '16/12 - 18/12 5 م', '16/12/2026 11 - 1 م']);
  });

  it('are hidden when one of them is no hour, or one sign cuts all', () => {
    hidden(['25.30 - 11.30', '10.60 - 11.30', '10.30.11.30', '10-30-11-30', '10.30 - 11.300']);
    hidden(['27/13 10.30', '27/12 10.30 45', '27/12 45.30']);
  });
});

describe('ranges of verses and pages', () => {
  it('stay side by side or line under line, when one goes on where the other ends', () => {
    stays(['حفظ 582-604\nمراجعة 562-581', '582-604\n562-581', 'الحفظ: 142-150\n151-157']);
    stays(['المراجعة 1-20 21-40 41-60', '1-20\n21-40', '142-150\n1-141', '1- 1-20\n2- 21-40']);
    stays(['142 - 150 / 151 - 157', '1 - 40 / 41 - 90', '582–604\n562–581', '1-20 ✅ 21-40']);
  });

  it('stay when each is short', () => {
    stays(['البقرة 255-257 / 285-286', 'الكهف 1-10 101-110', 'ص 50-60 / 61-70', '1-5 6-10 11-15']);
    stays(['(1-10) (101-110)', '100-105 110-115', '45/50 40/50']);
  });

  it('are hidden when they do not touch, go down, or start with a zero', () => {
    hidden(['1-20 21-40 60-90', '13-13 14-14', '100-120 121-119 120-140']);
    hidden(['50-123\n45-67', '12-34 56-78', '99-123 / 45-67', '12-34-35-67', '100-111 201-212']);
    hidden(['21-11 31-21', '05-09 010-012', '123-456\n789', '11-21 305']);
  });

  it('stay with a count under them, behind them in brackets or in the next sentence', () => {
    stays(['582-604\n10 آيات', '582 - 604\n10 آيات', '142-176\n2ـ سورة', '582-604؛ 10 آيات']);
    stays(['صفحة 102-120 (30 دقيقة)', '1-20 21-40\n5 آيات', '95/100\n10 آيات', '100-150\n9 آيات']);
    stays(['582-604(10 آيات)', '10.30 - 11.30\n10 آيات', '16/12 18/12\n10 حلقات']);
    stays(['1-20 21-40\n25 آية', '95/100 90/100\n11 آية', '10.30 - 11.30\n12 حلقة']);
    stays(['582-604\r\n10  آيات', '582-604\n\u200F10 آيات', '582-604\n10 آيات\u200F']);
    expect(maskPhones('582-604\n10')).toBe('•••');
  });

  it('stay whatever their length, when what is counted is no name and no word behind a number', () => {
    stays(['78 - 114\n10 صفحات', '50-60\n100 صفحة', '1-141 (45 دقيقة)', '٧٨-١١٤\n٣٧ سورة']);
    for (const range of ['100-151', '582-605', '604-582', '99-105', '582/604', '058-060'])
      expect(maskPhones(`${range}\n123 آيات`)).toBe('••• آيات');
    expect(maskPhones('604-582\n123 صفحات')).toBe('••• صفحات');
  });

  it('stay over the number of the next line when they are pages of the Quran, fifty at most', () => {
    stays(['100-150\n2- سورة', '554-604\n2- سورة', '603-604\n2- سورة']);
    for (const range of ['600-605', '582/604', '150-201', '604-582', '150-150'])
      expect(maskPhones(`${range}\n2- سورة`)).toBe('•••- سورة');
  });

  it('stay whatever their length under three to ten of a thing, which take the plural', () => {
    stays(['78 - 114\n10 آيات', '142-252\n10 آيات', '1-141\n١٠ حلقات', '1000-1500\n10 حصص']);
    for (const count of ['11 آيات', '010 آيات', '10 آية', '99 حصص'])
      expect(maskPhones(`78-114\n${count}`)).toBe(`••• ${count.replace(/^\S+ /u, '')}`);
  });

  it('verses stay in brackets of their own, inside what the Quran holds', () => {
    stays(['(18/10) (36/12)', '(2/255)(3/18)', '(114/6) (2/286)']);
    stays(['2/255 3/18', '2/255 - 3/190 - 9/129']);
    hidden(['12/34 56/78', '2/287 3/18', '2/0255 3/18']);
    hidden(['(115/6) (2/286', '(114/6) (2/287', '(018/10) (36/12']);
  });
});

describe('marks and counted lists', () => {
  it('a mark stays with its decimals or its percent sign', () => {
    stays([
      '98.75/100',
      '9.5/10 8.5/10',
      '18.5/20 17.5/20',
      '10/10 9/10 8.5/10',
      '4.5/5 5/5 10/20',
    ]);
    stays(['100% 95% 90%', '٩٨٫٧٥/١٠٠', '98.5% - 97.25%', '10/50 5/50', '100٪ ٩٥٪ ٩٠٪']);
    hidden([
      '098/100 090/100',
      '100.75/100',
      '98.75/101',
      '98.755/100',
      '101% 95% 90%',
      '100% 95% 90',
    ]);
  });

  it('a list counted up or down stays', () => {
    stays(['الأجزاء 30 29 28 27', 'السور 114 113 112', '30-29-28-27', 'جزء 30 / 29 / 28 / 27']);
    stays(['الأجزاء ٣٠ ٢٩ ٢٨ ٢٧ ٢٦', '1/2/3/4/5/6/7', '1. 2. 3. 4. 5. 6. 7.', '11 10 9 8 7']);
    hidden(['10 09 08 07', '10 11 12 013']);
    hidden(['30 29 28 26', '30 29 28 29', '100 99 98 97 95', '010 09 08 07', '1001 1000']);
  });

  it('a list of hours counts on from twelve to one', () => {
    stays(['المتاح 10 11 12 1', '9 10 11 12 1 2', '10-11-12-1-2']);
    hidden(['9 10 11 1 2', '10 11 12 2', '10 11 13 1']);
  });

  it('a list that only goes up stays when it begins below ten and ends as a day or a part', () => {
    stays([
      'الحلقات أيام 2 - 5 - 9 - 12 - 16',
      'الأجزاء 1 2 3 29 30',
      '٥ ١٠ ١٥ ٢٠ ٢٥',
      '7، 8 9 28 31',
    ]);
    hidden(['2 5 9 12 32', '2 9 5 12 16', '02 5 9 12 16', '2 5 5 12 16', '1 3 5 7 9 11 1']);
    hidden(['10 12 15 28', '1 2 3 4 5 6 9', '5 1015 20 25']);
  });

  it('a mark out of 15 or 25 stays, and a product that is right', () => {
    stays(['الدرجات 25/25 23/25 24/25', '15/15 14.5/15 12/15']);
    stays(['250 × 4 = 1000', '٢٥٠ × ٤ = ١٠٠٠', '12×250=3000']);
    hidden(['26/25 23/25', '16/15 14/15', '45/45 43/45', '250 × 4 = 1001', '250 × 4 - 1000']);
    hidden(['0501 250 × 4 = 1000', '250 × 4 = 1000 23', '250 × 4 = 1000 = 45']);
  });

  it('two groups of four are prices when both are whole fifties or name a currency', () => {
    stays(['1500 2000', '7500 9000', '9000-9500', '7250 / 9750', '9420$ 2540$', '9420 $ 2540']);
    stays(['1000 1250 1590', '250 9420']);
    hidden(['9420 2540', '7060-2580', '5510 2340', '9500 2540', '9420 2500', '9420 - 2540']);
  });

  it('round prices stay with their currency', () => {
    stays(['1500$ 2000$', '1500 $ 2000 $']);
  });
});
