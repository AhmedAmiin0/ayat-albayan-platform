import en from '@ab/shared/i18n/en.json';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DayBoard } from '@/features/teaching/schedule/grid/DayBoard/DayBoard';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { boardRows } from '@/features/teaching/schedule/overview';
import { T_ABRAR, T_FATMA, T_NOUR } from '@/features/teaching/schedule/overview-fixture';
import { ScheduleNav } from '@/features/teaching/schedule/ScheduleNav';
import type { AdminView } from '@/features/teaching/schedule/view';
import { configWrapper } from '@ab/web-kit/testing';

// The calendar in English (LTR): every word from en.json, Western digits, the same layout.
vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({ ...(await orig<object>()), locale: 'en' }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const BEFORE = new Date('2026-10-03T09:00:00.000Z');

describe('all-teachers calendar in English', () => {
  it('the day board reads in English', () => {
    const rows = boardRows([T_ABRAR, T_FATMA, T_NOUR], [lesson({ trial: true })], 'Asia/Riyadh');
    render(<DayBoard day="2026-10-04" rows={rows} now={BEFORE} onOpen={vi.fn()} />, { wrapper: configWrapper() });
    const abrar = screen.getByRole('region', { name: 'أبرار' });
    expect(within(abrar).getByText('Trial')).toBeTruthy();
    expect(within(abrar).getByText('4 of 10')).toBeTruthy();
    expect(within(abrar).getByText('Free 4:00 PM – 5:00 PM')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'نور' })).getByText(en.schedule.noWindows)).toBeTruthy();
    const ticks = [...document.querySelectorAll('[data-axis-hour]')].map((tick) => tick.textContent);
    expect(ticks).toEqual(['8 AM', '12 PM', '4 PM', '8 PM', '12 AM']);
  });

  it('a day off and the nav controls', () => {
    render(<DayBoard day="2026-10-05" rows={boardRows([T_FATMA], [], 'Asia/Riyadh')} now={BEFORE} onOpen={vi.fn()} />, { wrapper: configWrapper() });
    expect(screen.getByText('Day off · سفر')).toBeTruthy();
    const view: AdminView = { period: 'day', dayStyle: 'detailed', weekStyle: 'table', date: '2026-10-05' };
    const on = { onPeriod: vi.fn(), onDayStyle: vi.fn(), onWeekStyle: vi.fn() };
    const steps = { onStep: vi.fn(), onToday: vi.fn() };
    render(<ScheduleNav view={view} today="2026-10-03" {...on} {...steps} />);
    expect(screen.getByRole('button', { name: 'Day' }).getAttribute('aria-pressed')).toBe('true');
    const detailed = screen.getByRole('button', { name: en.schedule.viewDetailed });
    expect(detailed.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: en.schedule.nextDay })).toBeTruthy();
    expect(screen.getByText('Monday 5 October')).toBeTruthy();
  });
});
