import { otherZoneClock } from '@ab/time';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import { tzCity } from '@ab/web-kit/components/ui/form/TimeZoneSelect';
import { WeekdayTimePicker } from '@ab/web-kit/schedule/WeekdayTimePicker';
import {
  WEEKLY_FROM,
  WEEKLY_SEEDS,
  weeklyRead,
} from '@ab/web-kit/schedule/WeekdayTimePicker/weekly.fixtures';

// Sunday 4 October 2026, 17:00 in the course zone: the first lesson the row's clocks are read at.
const ROW = 'موعد يوم الأحد';

function openSunday(courseTz: string, teacherTz: string) {
  render(
    <WeekdayTimePicker
      days={[{ weekday: 0, time: '17:00' }]}
      onDays={vi.fn()}
      most={2}
      read={{ data: weeklyRead(WEEKLY_SEEDS, teacherTz), isError: false, onRetry: vi.fn() }}
      course={{ tz: courseTz, startsOn: WEEKLY_FROM, lessonsTotal: 8, usual: null }}
      blockBusy={false}
    />,
  );
  const row = screen.getByRole('region', { name: ROW });
  fireEvent.click(within(row).getByRole('button', { name: t.common.edit }));
  return row;
}

const clockIn = (courseTz: string, other: string) => {
  const at = new Date('2026-10-04T14:00:00.000Z');
  const opts = { tz: courseTz, cycle: '12', locale } as const;
  return otherZoneClock(at, other, opts) ?? '';
};

describe('a day’s time on the teacher’s and the viewer’s clocks', () => {
  it('the teacher’s clock shows only when it reads otherwise than the course’s', () => {
    const row = openSunday('Asia/Riyadh', 'Asia/Karachi');
    const teacher = t.lessonTimes.teacherTime.replace(
      '{time}',
      clockIn('Asia/Riyadh', 'Asia/Karachi'),
    );
    expect(within(row).getByText(teacher)).toBeTruthy();
    const viewer = new RegExp(t.lessonTimes.viewerTime.replace('{time}', '.*'));
    expect(within(row).queryByText(viewer)).toBeNull();
  });

  it('the viewer’s clock shows when the course runs in another zone', () => {
    const at = '2026-10-04T16:00:00.000Z'; // Sunday 17:00 London, 19:00 for a Riyadh viewer
    const row = openSunday('Europe/London', 'Europe/London');
    const clock = otherZoneClock(new Date(at), 'Asia/Riyadh', {
      tz: 'Europe/London',
      cycle: '12',
      locale,
    });
    const viewer = t.lessonTimes.viewerTime.replace('{time}', clock ?? '');
    expect(within(row).getByText(viewer)).toBeTruthy();
    const teacher = new RegExp(t.lessonTimes.teacherTime.replace('{time}', '.*'));
    expect(within(row).queryByText(teacher)).toBeNull();
  });

  it('a course in another zone than the viewer’s names its city beside the day’s time', () => {
    const row = openSunday('Africa/Cairo', 'Africa/Cairo');
    const city = tzCity('Africa/Cairo') ?? '';
    const at = t.schedule.inCity.replace('{time}', '5:00 م').replace('{city}', city);
    const title = t.booking.dayAt.replace('{day}', 'الأحد').replace('{time}', at);
    expect(within(row).getByText(title)).toBeTruthy();
  });

  it('a course in the viewer’s own zone shows the time alone', () => {
    const row = openSunday('Asia/Riyadh', 'Asia/Riyadh');
    const title = t.booking.dayAt.replace('{day}', 'الأحد').replace('{time}', '5:00 م');
    expect(within(row).getByText(title)).toBeTruthy();
  });
});
