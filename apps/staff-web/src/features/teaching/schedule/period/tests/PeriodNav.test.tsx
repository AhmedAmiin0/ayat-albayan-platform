import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { PeriodNav } from '@/features/teaching/schedule/period';

function draw(period: 'day' | 'week' | 'month', date: string) {
  const on = { onPeriod: vi.fn(), onStep: vi.fn(), onToday: vi.fn() };
  render(<PeriodNav period={period} date={date} today="2026-10-06" note="بتوقيتك" {...on} />);
  return on;
}

describe('PeriodNav', () => {
  it('switches the period from the group named «مدة العرض»', () => {
    const on = draw('week', '2026-10-06');
    const group = screen.getByRole('group', { name: t.schedule.periodLabel });
    expect(group.querySelector('[aria-pressed="true"]')?.textContent).toBe(t.schedule.viewWeek);
    fireEvent.click(screen.getByRole('button', { name: t.schedule.viewMonth }));
    expect(on.onPeriod).toHaveBeenCalledWith('month');
  });

  it('steps a month and turns today off on the current one', () => {
    const on = draw('month', '2026-10-20');
    expect(screen.getByText('أكتوبر 2026')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: t.teacherSchedule.thisMonth }).hasAttribute('disabled'),
    ).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: t.teacherSchedule.nextMonth }));
    fireEvent.click(screen.getByRole('button', { name: t.teacherSchedule.prevMonth }));
    expect(on.onStep.mock.calls).toEqual([[1], [-1]]);
  });

  it('shows previous and next as arrows on a phone, still named by their words', () => {
    draw('week', '2026-10-06');
    for (const name of [t.schedule.prevWeek, t.schedule.nextWeek]) {
      const button = screen.getByRole('button', { name });
      expect(button.querySelector('svg')).toBeTruthy();
      expect(screen.getByText(name).className).toContain('max-sm:sr-only');
    }
  });

  it('titles a week from its Saturday and goes back to this week', () => {
    const on = draw('week', '2026-10-14');
    expect(screen.getByText(t.schedule.weekOf.replace('{date}', '10 أكتوبر'))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.schedule.thisWeek }));
    expect(on.onToday).toHaveBeenCalled();
  });
});
