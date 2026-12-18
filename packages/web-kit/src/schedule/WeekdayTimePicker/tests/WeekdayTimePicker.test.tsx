import { counted } from '@ab/core';
import type { DayPick } from '@ab/schedule';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { WeekdayTimePicker } from '@ab/web-kit/schedule/WeekdayTimePicker';
import type { WeekdayTimePickerProps } from '@ab/web-kit/schedule/WeekdayTimePicker';
import {
  WEEKLY_FROM,
  WEEKLY_SEEDS,
  weeklyRead,
} from '@ab/web-kit/schedule/WeekdayTimePicker/weekly.fixtures';
import { timeText } from '@ab/web-kit/schedule/WeekdayTimePicker/words.helpers';

const course = { tz: 'Asia/Riyadh', startsOn: WEEKLY_FROM, lessonsTotal: 4, usual: null };
const read = { data: weeklyRead(WEEKLY_SEEDS), isError: false, onRetry: vi.fn() };

const props = (over: Partial<WeekdayTimePickerProps> = {}): WeekdayTimePickerProps => ({
  days: [],
  onDays: vi.fn(),
  most: 2,
  read,
  course,
  blockBusy: false,
  ...over,
});

const sunday = () => screen.getByRole('region', { name: 'موعد يوم الأحد' });
const SUNDAY_1730: DayPick[] = [{ weekday: 0, time: '17:30' }];

describe('WeekdayTimePicker: days, then a time per day over every course week', () => {
  it('nothing picked: the hint asks for days and the gap line says none is picked', () => {
    render(<WeekdayTimePicker {...props()} />);
    expect(screen.getByText(counted(t.booking.pickUpToNDays, 2))).toBeTruthy();
    expect(screen.getByText(t.booking.noDays)).toBeTruthy();
  });

  it('ticking a day adds it with no time yet', () => {
    const p = props();
    render(<WeekdayTimePicker {...p} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'الأحد' }));
    expect(p.onDays).toHaveBeenCalledWith([{ weekday: 0, time: null }]);
  });

  it('a day with no time opens on the first part with a free time; a chip picks it', () => {
    const p = props({ days: [{ weekday: 0, time: null }] });
    render(<WeekdayTimePicker {...p} />);
    fireEvent.click(within(sunday()).getByRole('button', { name: t.common.edit }));
    expect(screen.getByRole('group', { name: t.courseDays.partOfDay.afternoon })).toBeTruthy();
    expect(screen.getByText(t.booking.pickDayTimes)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: timeText('16:00') }));
    expect(p.onDays).toHaveBeenCalledWith([{ weekday: 0, time: '16:00' }]);
  });

  it('past the plan’s days a tap is refused: nothing changes and the reason is said', () => {
    const p = props({ most: 1, days: [{ weekday: 0, time: '16:00' }] });
    render(<WeekdayTimePicker {...p} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'الأربعاء' }));
    expect(p.onDays).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe(counted(t.courseDays.mostReached, 1));
  });

  it('fewer days than the plan: a quiet note that the lessons run over more weeks', () => {
    render(<WeekdayTimePicker {...props({ days: [{ weekday: 0, time: '16:00' }] })} />);
    expect(screen.getByRole('status').textContent).toBe(t.booking.fewerDaysNote);
  });

  it('a free time: free every week; the lesson list counts its dates', () => {
    const days = [
      { weekday: 0, time: '16:00' },
      { weekday: 3, time: '19:30' },
    ];
    render(<WeekdayTimePicker {...props({ days })} />);
    expect(screen.getAllByText(t.courseDays.status.free)).toHaveLength(2);
    expect(screen.getByText(/^4 حلقات/)).toBeTruthy();
  });

  it('the admin keeps a time busy in a course week: said with its date and in the list', () => {
    render(<WeekdayTimePicker {...props({ days: SUNDAY_1730 })} />);
    expect(within(sunday()).getByText(counted(t.courseDays.status.busyOn, 1), { exact: false }))
      .toBeTruthy();
    expect(screen.getByText(/^يتعارض مع حلقة أخرى/)).toBeTruthy();
    expect(screen.queryByText(t.courseDays.status.blocked)).toBeNull();
  });

  it('a clash past the last lesson does not count (busy on 18 Oct and 1 Nov, ends 25 Oct)', () => {
    render(<WeekdayTimePicker {...props({ days: SUNDAY_1730 })} />);
    expect(within(sunday()).queryByText(counted(t.courseDays.status.busyOn, 2), { exact: false }))
      .toBeNull();
  });

  it('sales: a busy time cannot be picked and the plan waits for another time', () => {
    const days: DayPick[] = [{ weekday: 0, time: '17:00' }];
    render(<WeekdayTimePicker {...props({ days, blockBusy: true })} />);
    fireEvent.click(within(sunday()).getByRole('button', { name: t.common.edit }));
    const busy = screen.getByRole('radio', { name: new RegExp(timeText('17:30')) });
    expect(busy.hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(t.courseDays.status.blocked)).toBeTruthy();
  });

  it('sales with a busy time already picked: the row says so and the plan cannot go on', () => {
    render(<WeekdayTimePicker {...props({ days: SUNDAY_1730, blockBusy: true })} />);
    expect(within(sunday()).getByText(/محجوز/).className).toMatch(/text-danger/);
    expect(screen.getByText(t.courseDays.status.blocked)).toBeTruthy();
  });

  it('a change opens the part of the course’s usual time', () => {
    const days: DayPick[] = [{ weekday: 3, time: null }];
    render(<WeekdayTimePicker {...props({ days, course: { ...course, usual: '19:30' } })} />);
    fireEvent.click(screen.getByRole('button', { name: t.common.edit }));
    expect(screen.getByRole('group', { name: t.courseDays.partOfDay.evening })).toBeTruthy();
  });

  it('loading says so; a failed read offers a retry', () => {
    const onRetry = vi.fn();
    const loading = props({ read: { ...read, data: undefined } });
    const { rerender } = render(<WeekdayTimePicker {...loading} />);
    expect(screen.getByText(t.common.loading)).toBeTruthy();
    const failed = props({ read: { data: undefined, isError: true, onRetry } });
    rerender(<WeekdayTimePicker {...failed} />);
    fireEvent.click(screen.getByRole('button', { name: t.common.retry }));
    expect(onRetry).toHaveBeenCalled();
    expect(screen.getByText(t.booking.slotsError, { exact: false })).toBeTruthy();
  });
});
