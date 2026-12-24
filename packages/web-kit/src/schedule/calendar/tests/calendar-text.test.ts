import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  blockLabel,
  dayNumber,
  dayTitle,
  fillSlots,
  groupLabel,
  hourText,
  minuteText,
  openDayLabel,
  weekdayShort,
} from '@ab/web-kit/schedule/calendar/calendar-text';

const ENTRY = {
  time: '5:00 م',
  title: 'Student A',
  detail: 'Teacher B',
  status: { tone: 'ok' as const, glyph: 'fill' as const, label: 'مؤكدة' },
};

describe('calendar text', () => {
  it('fills every slot and leaves an unknown one as written', () => {
    expect(fillSlots('{a} و{b} {c}', { a: '1', b: '2' })).toBe('1 و2 {c}');
  });

  it('reads hours and wall minutes on the 12-hour clock', () => {
    expect(hourText(0)).toBe('12 ص');
    expect(hourText(13)).toBe('1 م');
    expect(minuteText(17 * 60 + 30)).toBe('5:30 م');
    expect(minuteText(1440)).toBe('12:00 ص');
  });

  it('names a day by its weekday and date', () => {
    expect(dayTitle('2026-10-03')).toBe('السبت 3 أكتوبر');
  });

  it('has a short weekday for a narrow month head', () => {
    expect(weekdayShort('2026-10-03')).toBe('س');
    expect(weekdayShort('2026-10-07')).toBe('ر');
  });

  it('speaks a lesson with its students, teacher, day, time and status', () => {
    expect(blockLabel(ENTRY, '2026-10-04')).toBe(
      'Student A مع Teacher B، الأحد 4 أكتوبر 5:00 م، مؤكدة',
    );
  });

  it('speaks a group with its count, day and time span', () => {
    const label = groupLabel({ count: 4, date: '2026-10-04', start: 17 * 60, end: 19 * 60 });
    expect(label).toBe(
      fillSlots(t.scheduleViews.groupLabel, {
        count: '4',
        day: 'الأحد 4 أكتوبر',
        from: '5:00 م',
        to: '7:00 م',
      }),
    );
  });
});

describe('day words', () => {
  it('reads a month cell number and a day button name with its count', () => {
    expect(dayNumber('2026-10-04')).toBe('4');
    expect(openDayLabel('2026-10-04', 3)).toBe('افتح يوم الأحد 4 أكتوبر، الحلقات: 3');
  });
});
