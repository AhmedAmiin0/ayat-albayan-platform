import { counted } from '@ab/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { DayToggles } from './DayToggles';

const WEEK = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const names = () => screen.getAllByRole('checkbox').map((box) => box.closest('label')?.textContent);

describe('DayToggles: the lesson days as one checkbox group', () => {
  it('«الأيام المتاحة *» runs السبت → الجمعة, each box named by its day', () => {
    render(<DayToggles legend={t.booking.pickDays} value={[0]} onToggle={vi.fn()} required />);
    const legend = screen.getByRole('group').querySelector('legend');
    expect(legend?.textContent).toContain('الأيام المتاحة *');
    expect(names()).toEqual(WEEK);
    expect(screen.getByRole('checkbox', { name: 'الأحد', checked: true })).toBeTruthy();
  });

  it('a press reports its weekday and changes nothing itself (the caller decides)', () => {
    const onToggle = vi.fn();
    render(<DayToggles legend="الأيام" value={[]} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'الأربعاء' }));
    expect(onToggle).toHaveBeenCalledWith(3);
    expect(screen.getByRole('checkbox', { name: 'الأربعاء', checked: false })).toBeTruthy();
  });

  it('the live status is mounted empty, then says why a tap was refused', () => {
    const { rerender } = render(<DayToggles legend="الأيام" value={[0]} onToggle={vi.fn()} />);
    expect(screen.getByRole('status').textContent).toBe('');
    const text = counted(t.courseDays.mostReached, 1);
    const status = { text, tone: 'act' as const };
    rerender(<DayToggles legend="الأيام" value={[0]} onToggle={vi.fn()} status={status} />);
    expect(screen.getByRole('status').textContent).toBe(text);
    expect(screen.getByRole('status').className).toMatch(/text-act/);
    expect(screen.getByRole('checkbox', { name: 'الأحد', checked: true })).toBeTruthy();
  });

  it('a locked day is ticked, cannot be unticked and is counted once', () => {
    render(<DayToggles legend="الأيام" value={[0, 3]} locked={0} onToggle={vi.fn()} />);
    const sunday = screen.getByRole('checkbox', { name: 'الأحد', checked: true });
    expect(sunday.hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(counted(t.booking.perWeek, 2))).toBeTruthy();
  });

  it('a hint under the legend; every box has the 44 px label as its target', () => {
    render(<DayToggles legend="الأيام" value={[]} onToggle={vi.fn()} hint="اختر يومًا" />);
    expect(screen.getByText('اختر يومًا')).toBeTruthy();
    for (const box of screen.getAllByRole('checkbox')) {
      expect(box.closest('label')?.className).toMatch(/min-h-11/);
    }
  });
});
