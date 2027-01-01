import { describe, expect, it } from 'vitest';
import { monthDays } from '../month-days';

const lesson = (id: string, iso: string) => ({ id, starts_at: iso });

describe('monthDays', () => {
  const lessons = [
    lesson('a', '2026-12-24T09:00:00+03:00'),
    lesson('b', '2026-12-24T10:00:00+03:00'),
    lesson('c', '2026-12-24T11:00:00+03:00'),
    lesson('d', '2026-12-24T12:00:00+03:00'),
    lesson('late', '2026-12-25T00:30:00+03:00'),
  ];
  const base = { date: '2026-12-10', today: '2026-12-24', lessons, rows: 3 };

  it('whole weeks from Saturday, the edge days marked out of the month', () => {
    const weeks = monthDays({ ...base, zone: 'Asia/Riyadh' });
    expect(weeks).toHaveLength(5);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect([weeks[0]?.[0]?.date, weeks[0]?.[0]?.inMonth]).toEqual(['2026-11-28', false]);
  });

  it('a busy day shows two lines and «+2», today is marked', () => {
    const day = monthDays({ ...base, zone: 'Asia/Riyadh' })
      .flat()
      .find((d) => d.date === '2026-12-24');
    expect([day?.lines.map((l) => l.id), day?.more, day?.total, day?.today]).toEqual([
      ['a', 'b'],
      2,
      4,
      true,
    ]);
  });

  it('a lesson just after midnight in Riyadh is on the day before in Cairo', () => {
    const cell = (zone: string, date: string) =>
      monthDays({ ...base, zone })
        .flat()
        .find((d) => d.date === date);
    expect(cell('Asia/Riyadh', '2026-12-25')?.total).toBe(1);
    expect(cell('Africa/Cairo', '2026-12-25')?.total).toBe(0);
    expect(cell('Africa/Cairo', '2026-12-24')?.total).toBe(5);
  });
});
