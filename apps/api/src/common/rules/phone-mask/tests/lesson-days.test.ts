import { describe, expect, it } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';
import { hidden, stays } from './phone-texts';

describe('lesson days', () => {
  it('stay with blanks alone between them', () => {
    stays(['الحلقات 16/12/2026 18/12/2026 20/12/2026', '18/7/1448 27/12/2026']);
    stays(['16/12 18/12 20/12', '16/12/2026؟ 18/12/2026', '3-1 5-1 7-1 10-1']);
  });

  it('stay with a dash or a dot inside', () => {
    stays(['إجازة من 16-12 - 20-12', 'إجازة 16.12 - 20.12', 'إجازة 16-12 - 20-12-2026']);
    stays(['28-12 / 30-12 / 1-1', '28.12 - 30.12 - 1.1', '16-12-26 - 20-12-26']);
  });

  it('stay with a year of two digits and an hour behind it', () => {
    stays(['16-12-26 5 م', '16/12/26 (5 م)', '16-12-26 5-6 م', '16-12-26 10.30']);
    stays(['16-12-26 12 ظهرا', '16-12-26 ١٠ صباحًا', '16/12/26 5 pm', '16/12 18/12 5 عصرا']);
    for (const hour of ['13 م', '05 م', '5 مواعيد'])
      expect(maskPhones(`16-12-26 ${hour}`)).toBe(`••• ${hour.replace(/^\S+ /u, '')}`);
    hidden([
      '16-12-26 5',
      '16/12/26 5',
      '16-12-26 50',
      '16.12.26 5',
      '16-13-26 5',
      '16-12-56 5',
      '16-12-26-5',
    ]);
  });

  it('stay with an hour behind them, whatever stands before its minutes', () => {
    stays(['16/12/2026 17-00', '16/12/2026 (17-00)', '16/12/2026 17 - 30', '2026-12-16 17-30']);
    stays(['16/12/2026 17 30', '16/12/2026 5 30 م', '16/12/2026 5 6', '16/12/2026 09 05']);
    stays(['27/12 17.45', '27/12 (17.45)', '27/12 - 28/12 17.45 - 18.45']);
    hidden(['16/12/2026 25 30', '16/12/2026 17 75', '16/12/2026 25-00', '27/12-17.45']);
    hidden(['16/12/2026 17-00 17-45', '2026-12-16 17-75', '2026-12-16  2026-12-20']);
  });

  it('stay with a range of any length beside them, unless the day may begin a number', () => {
    stays([
      'واجب 16/12/2026\n1-141',
      '16/12/2026 (78-114)',
      '16/12/2026\n18/10',
      '142-286 16-12-2026',
    ]);
    hidden([
      '2010-01-23 45-67',
      '2010-01-23 45/67',
      '2010-01-23\n45-48',
      '2010-01-23\n5/67',
      '16/12/2026\n45/67',
    ]);
  });

  it('stay with sure pieces beside them, however many', () => {
    stays([
      '16/12/2026 98.5/100\n582-604\n10.30',
      '16/12/2026 5-6\n18/12/2026 5-6\n20/12/2026 5-6',
    ]);
    stays(['1- 16/12/2026 5-6\n2- 18/12/2026 5-6\n3- 20/12/2026 5-6']);
    const lessons = Array.from({ length: 14 }, (_, i) => `${i + 1}- ${i + 3}/12/2026`);
    stays([lessons.join('\n')]);
  });

  it('stay beside a number on the next line, but for a bare number in front of them', () => {
    expect(maskPhones('2- 16/12/2026\n0100 123 4567')).toBe('2- 16/12/2026\n•••');
    expect(maskPhones('0100 123 4567\n16/12/2026 98.5/100')).toBe('•••\n16/12/2026 98.5/100');
    hidden([
      '501 23-45\n67 16/12/2026',
      '501 23-45\n67- 16/12/2026',
      '501 2345\n16/12/2026 1-67',
      '16/12/2026 17-45\n501 2345',
    ]);
  });

  it('stay with their numbers in a list, and with pages and a count under them', () => {
    stays(['1- 16/12\n2- 18/12\n3- 20/12', '16/12/2026\n582-604\n10 آيات', '16/12/2026 98.5/100']);
  });
});
