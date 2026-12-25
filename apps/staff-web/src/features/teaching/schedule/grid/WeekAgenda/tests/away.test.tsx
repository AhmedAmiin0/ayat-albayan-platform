import type { LessonView, OverviewTeacher } from '@ab/schedule';
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  CAIRO,
  HOURS,
  OFF,
  RIYADH_DAYS,
} from '@/features/people/teachers/time-off/testing/leave.fixtures';
import { WeekGrid } from '@/features/teaching/schedule/grid/WeekGrid';
import { FATMA, lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { T_FATMA, T_NOUR } from '@/features/teaching/schedule/overview-fixture';
import { renderLeave } from '@/test/leave-harness';

const AWAY = t.hr.standIn.web.inLeave;
const NONE = t.schedule.noLessons;
const NOW = new Date('2027-01-17T09:00:00.000Z');
const away = (span: typeof HOURS): OverviewTeacher => ({
  ...T_FATMA,
  tz: CAIRO,
  time_off: [{ ...OFF, ...span, reason: null }],
});
const ON_TUESDAY = lesson({ starts_at: '2027-01-19T14:00:00.000Z', teacher: FATMA });

interface Shown {
  teachers?: OverviewTeacher[];
  lessons?: LessonView[];
  on?: boolean;
}

/** The week of Saturday 16 January 2027 at a phone's width, read in Riyadh. */
function show({ teachers = [away(OFF)], lessons = [], on = true }: Shown = {}) {
  const week = { week: '2027-01-16', today: '2027-01-17', now: NOW, onOpen: vi.fn() };
  renderLeave(<WeekGrid {...week} teachers={teachers} lessons={lessons} />, { on });
}
const dayText = (day: RegExp) => screen.getByRole('region', { name: day }).textContent;

beforeEach(() => {
  const narrow = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => narrow),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a teacher on leave in the week of a phone (docs/81 §5.11)', () => {
  it('is on every day of the leave, and on no other day', () => {
    show();
    for (const day of [/17 يناير/, /18 يناير/, /19 يناير/]) {
      expect(dayText(day)).toContain(AWAY);
      expect(dayText(day)).not.toContain(NONE);
    }
    for (const day of [/16 يناير/, /20 يناير/]) {
      expect(dayText(day)).toContain(NONE);
      expect(dayText(day)).not.toContain(AWAY);
    }
  });

  it('is named when the week has several teachers; who is there and free is not listed', () => {
    show({ teachers: [away(OFF), T_NOUR] });
    expect(dayText(/18 يناير/)).toContain(FATMA.display_name_ar);
    expect(dayText(/18 يناير/)).not.toContain(T_NOUR.display_name_ar);
  });

  it('stands beside a lesson that is still in the leave', () => {
    show({ lessons: [ON_TUESDAY] });
    const day = within(screen.getByRole('region', { name: /19 يناير/ }));
    expect(day.getByText(AWAY)).toBeTruthy();
    expect(day.getByRole('button')).toBeTruthy();
  });

  it('stands beside a late lesson that is on the next day for the reader, as its own day', () => {
    const cairoDay = { starts_at: '2027-01-16T22:00:00.000Z', ends_at: '2027-01-17T22:00:00.000Z' };
    const late = lesson({ starts_at: '2027-01-17T21:15:00.000Z', teacher: FATMA });
    show({ teachers: [away(cairoDay)], lessons: [late] });
    expect(dayText(/18 يناير/)).toMatch(new RegExp(`${AWAY} · الأحد، 17 يناير`));
  });

  it('a leave of a part of the day says from when to when', () => {
    show({
      teachers: [
        away({
          ...HOURS,
          starts_at: '2027-01-21T07:00:00.000Z',
          ends_at: '2027-01-21T11:00:00.000Z',
        }),
      ],
    });
    expect(dayText(/21 يناير/)).toMatch(new RegExp(`${AWAY} · .*10:00 ص – .*2:00 م`));
  });

  it('days typed in an office elsewhere are the same three days', () => {
    show({ teachers: [away(RIYADH_DAYS)] });
    expect(screen.getAllByText(AWAY)).toHaveLength(3);
  });
});

describe('with the part off the week is as before', () => {
  it('a day off adds nothing', () => {
    show({ on: false });
    expect(screen.getAllByText(NONE)).toHaveLength(7);
    expect(screen.queryByText(new RegExp(`${AWAY}|${t.schedule.dayOff}`))).toBeNull();
  });

  it('nor beside a lesson', () => {
    show({ on: false, lessons: [ON_TUESDAY] });
    expect(screen.getAllByText(NONE)).toHaveLength(6);
    expect(screen.queryByText(new RegExp(`${AWAY}|${t.schedule.dayOff}`))).toBeNull();
  });
});
