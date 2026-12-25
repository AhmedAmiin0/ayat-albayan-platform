import { describe, expect, it } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';

const stays = (texts: readonly string[]): void =>
  expect(texts.map((text) => maskPhones(text))).toEqual(texts);

describe('a day beside a short number: how a lesson is agreed on', () => {
  it('stays with the bare hour behind it', () => {
    stays(['الحصة القادمة الأربعاء 16/12/2026 5 م', 'من 16/12/2026 5 م إلى 6 م']);
    stays(['16-12-2026 (5 م)', '16-12-2026 (5م)', '2026-12-16 5pm', '١٦/١٢/٢٠٢٦ ٥ م']);
    stays(['أم سارة: نؤجل إلى 16/12/2026 5 م', 'أعتذر، نعوضها 16/12/2026 5 م']);
    stays(['16/12/2026 05 م', '16/12/2026 - 5 م', '16/12/2026 17.30', '16/12/2026 5-6 م']);
  });

  it('stays with a mark or a count behind it, on its line or the next', () => {
    stays(['الاختبار 16/12/2026 100 درجة', 'تقرير 16/12/2026\n10 آيات حفظ']);
    stays(['واجب 16/12/2026\n1- سورة الفاتحة', 'واجب 16/12/2026\r\n1ـ سورة الفاتحة']);
  });

  it('stays with a two-digit year, a time or an hour behind it', () => {
    stays(['16/12/26 5:30 م', '16/12/26 5 م', '16/12/26 - 18/12/26']);
  });

  it('stays behind its number in a list, line after line', () => {
    stays(['1- 16/12/2026\n2- 18/12/2026\n3- 20/12/2026', '16/12/2026\n18/12/2026\n20/12/2026']);
    stays(['الساعة 5 16/12/2026']);
  });

  it('stays in a list or a range of days, whole or without the year', () => {
    stays([
      'الحلقات 16/12 - 18/12 - 20/12',
      'إجازة من 16/12 - 20/12/2026',
      '05/01 - 07/01 - 09/01',
    ]);
    stays(['16/12/2026 - 18/12/2026 - 20/12/2026', '16/12/2026 - 20/12/2026 5 م']);
  });

  it('a number behind a day is masked, however it starts', () => {
    for (const text of [
      '16/12/2026 0100 123 4567',
      '16/12/2026 010 0123 4567',
      '16/12/2026 100 123 4567',
      '16/12/26 0100 123 4567',
      '16/12/2026 - 0100',
      '16/12/2026/123456',
      '010 16/12/2026',
      '16/12/2026 5 6 7',
      '2010-01-23-45-67',
      '2010.01.23.45.67',
      '2010-01-23 45-67',
      '2010-01-23-456',
      '0100\n1ـ2345678',
    ])
      expect(maskPhones(text)).toBe('•••');
    expect(maskPhones('16/12/2026\n01001234567')).toBe('16/12/2026\n•••');
    expect(maskPhones('0100 123 4567\r\n16/12/2026')).toBe('•••\r\n16/12/2026');
    for (const cut of [
      '010 012\n34 16/12/2026',
      '16/12/2026\n0100 12\n34 567890',
      '16/12/2026 010\n01234567',
    ])
      expect(maskPhones(cut)).toBe('•••');
    expect(maskPhones('16/12/2026 5 م 01001234567')).toBe('16/12/2026 5 م •••');
  });

  it('a number cut like days without being any is masked', () => {
    for (const text of [
      '16/13 - 18/12/2026',
      '32/12/26 5',
      '16-12-26-100',
      '16/12/19 100',
      '05/32 - 05/33',
    ])
      expect(maskPhones(text)).toBe('•••');
  });
});

describe('an hour behind a day whose month is a word', () => {
  it('stays with the year before it', () => {
    stays(['الأربعاء 16 ديسمبر 2026 10.30 ص', '16 ديسمبر 2026 10.30 - 11.30', '٢٠٢٦ ١٠.٣٠']);
    for (const cut of ['2010 10.30', '2026 10.75', '2026 25.30', '2026 10.30 11.30', '2026 1030'])
      expect(maskPhones(cut)).toBe('•••');
  });
});

describe('the day in a file name a phone or WhatsApp gives by itself', () => {
  it('stays, with its time and its copy number', () => {
    stays(['IMG-20261216-WA0012.jpg', '20261216_103045.jpg', 'lesson-2026-12-16-1.pdf']);
    stays(['WhatsApp Image 2026-12-16 at 14.05.22 (1).jpeg', 'Screenshot_20261216-103045.png']);
    stays(['PXL_20261216_103045123.jpg', 'IMG_20261216_103045_1.jpg']);
    stays(['signal-2026-12-16-103045.jpg', 'Screenshot 2026-12-16 103045.png']);
  });

  it('stays, with its time cut by dashes or without a time', () => {
    stays(['Screenshot_2026-12-16-10-30-45-123_com.whatsapp.jpg', 'photo_2026-12-16_10-30-45.jpg']);
    stays(['video_2026-12-16_14-35-52.mp4', 'Recording_20261216.m4a', 'PXL-20261216.jpeg']);
  });

  it('stays with a copy number of two digits, and with words behind its ending', () => {
    stays(['20261216_103045_12.jpg', '14.05.22 (12).jpeg', 'Recording_20261216.m4a من أم سارة']);
  });

  it('stays in the name of a file saved on a computer, of a second copy, and with underscores', () => {
    stays(['WhatsApp Image 2026-12-16 at 10.30.45_1a2b3c4d.jpg', 'at 10.30.45_a1234567.jpeg']);
    stays([
      'IMG_20261216_103045(1).jpg',
      'IMG_20261216_103045 (12).jpg',
      '20261216_103045123(2).jpg',
    ]);
    stays(['واجب_16_12_2026.pdf', 'lesson_2026_12_16.pdf', 'واجب_16_12_2026_2.pdf']);
    expect(maskPhones('at 10.30.45_12345678.jpg')).toBe('at •••.jpg');
    expect(maskPhones('at 10.75.45_1a2b3c4d.jpg')).toBe('at •••.jpg');
    expect(maskPhones('at 10.30.45_1a2b3c4d5.jpg')).toBe('at •••a2b3c4d5.jpg');
    expect(maskPhones('91_23_4567.pdf')).toBe('•••.pdf');
    expect(maskPhones('IMG_20261216_103045(123).jpg')).toBe('IMG_•••.jpg');
  });

  it('a number beside such a name is masked with it', () => {
    for (const run of ['0100 20261216_103045', '0100 2026-12-16 103045', '0100 14.05.22 (1)'])
      expect(maskPhones(run)).toMatch(/^•••\)?$/u);
    expect(maskPhones('14.05.22 (1234')).toBe('•••');
    expect(maskPhones('Recording_20261216 a.m4a')).toBe('Recording_••• a.m4a');
  });

  it('a number in the shape of such a name is masked', () => {
    expect(maskPhones('photo_2026-12-16_10-75-45.jpg')).toBe('photo_•••.jpg');
    expect(maskPhones('photo_2026-13-16_10-30-45.jpg')).toBe('photo_•••.jpg');
    expect(maskPhones('photo_2026-12-16_10-30-45-1234.jpg')).toBe('photo_•••.jpg');
    expect(maskPhones('Recording_20261316.m4a')).toBe('Recording_•••.m4a');
    expect(maskPhones('Recording_20261216')).toBe('Recording_•••');
    expect(maskPhones('Recording_20261216.pages')).toBe('Recording_•••.pages');
    expect(maskPhones('رقمي_20261216.m4a')).toBe('رقمي_•••.m4a');
    expect(maskPhones('call 20261216.m4a')).toBe('call •••.m4a');
    expect(maskPhones('IMG-01001234-WA0012.jpg')).toBe('IMG-•••.jpg');
    expect(maskPhones('20261316_103045.jpg')).toBe('•••.jpg');
    expect(maskPhones('20261216_993045.jpg')).toBe('•••.jpg');
    expect(maskPhones('2026-12-16-993045.jpg')).toBe('•••.jpg');
    expect(maskPhones('24.05.22 (1).jpg')).toBe('•••.jpg');
    expect(maskPhones('20261216.pdf')).toBe('•••.pdf');
    expect(maskPhones('20261216_103045 0100 123 4567.jpg')).toBe('•••.jpg');
  });
});
