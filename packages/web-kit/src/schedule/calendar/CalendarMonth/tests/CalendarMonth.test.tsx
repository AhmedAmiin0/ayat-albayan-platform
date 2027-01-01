import { monthDays } from '@ab/client-core';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { CalendarMonth } from '@ab/web-kit/schedule/calendar/CalendarMonth';
import {
  aLesson,
  fixtureEntry,
  type FixtureLesson,
} from '@ab/web-kit/schedule/calendar/testing/calendar.fixture';

const SUNDAY = '2026-10-04';

function draw(lessons: FixtureLesson[]) {
  const onLesson = vi.fn();
  const onDay = vi.fn();
  const weeks = monthDays({ date: SUNDAY, today: SUNDAY, lessons, zone: 'Asia/Riyadh', rows: 4 });
  render(<CalendarMonth weeks={weeks} entry={fixtureEntry} onLesson={onLesson} onDay={onDay} />);
  return { onLesson, onDay };
}

const at = (id: string, hour: number) => aLesson({ id, date: SUNDAY, hour });

describe('CalendarMonth', () => {
  it('draws whole weeks with today marked and every day opening itself', () => {
    const { onDay } = draw([]);
    const root = screen.getByRole('group', { name: t.teacherSchedule.monthGrid });
    expect(root.dataset.testid).toBe('calendar-month');
    const days = within(root).getAllByRole('button', { name: /^افتح يوم/ });
    expect(days).toHaveLength(42);
    expect(days[0]?.getAttribute('aria-label')).toContain('السبت 26 سبتمبر');
    const today = days.find((d) => d.getAttribute('aria-current') === 'date');
    expect(today?.getAttribute('aria-label')).toBe('افتح يوم الأحد 4 أكتوبر، الحلقات: 0');
    fireEvent.click(today as HTMLElement);
    expect(onDay).toHaveBeenCalledWith(SUNDAY);
  });

  it('heads each weekday with its short name below sm and its full name above', () => {
    draw([]);
    const root = screen.getByRole('group', { name: t.teacherSchedule.monthGrid });
    expect(within(root).getByText('س').className).toContain('sm:hidden');
    expect(within(root).getByText('السبت').className).toContain('max-sm:hidden');
  });

  it('gives every line and «+n» a 44px target at every width', () => {
    draw(['A', 'B', 'C', 'D', 'E'].map((id, i) => at(id, 16 + i)));
    const targets = [
      ...screen.getAllByRole('button', { name: /^Student/ }),
      screen.getByRole('button', { name: 'حلقتان أخريان' }),
    ];
    for (const b of targets) expect(b.className).toMatch(/(^| )min-h-11( |$)/);
    for (const b of targets) expect(b.className).not.toContain('sm:min-h-8');
  });

  it('shows the lines that fit, each a named button, then «+n» opening the day', () => {
    const { onLesson, onDay } = draw([
      at('A', 16),
      at('B', 17),
      at('C', 18),
      at('D', 19),
      at('E', 20),
    ]);
    const lines = screen.getAllByRole('button', { name: /^Student/ });
    expect(lines.map((l) => l.textContent)).toEqual([
      '4:00 مStudent A · Teacher B',
      '5:00 مStudent B · Teacher B',
      '6:00 مStudent C · Teacher B',
    ]);
    expect(lines[0]?.getAttribute('aria-label')).toBe(
      'Student A مع Teacher B، الأحد 4 أكتوبر 4:00 م، مؤكدة',
    );
    fireEvent.click(lines[1] as HTMLElement);
    expect(onLesson).toHaveBeenCalledWith(expect.objectContaining({ id: 'B' }), SUNDAY);
    const more = screen.getByRole('button', { name: 'حلقتان أخريان' });
    expect(more.textContent).toBe('+2');
    fireEvent.click(more);
    expect(onDay).toHaveBeenCalledWith(SUNDAY);
  });

  it('keeps a struck glyph on a cancelled line so colour is not the only sign', () => {
    draw([{ ...at('A', 16), status: 'cancelled' }]);
    const line = screen.getByRole('button', { name: /^Student A/ });
    expect(line.querySelector('[data-glyph="struck"]')).not.toBeNull();
    expect(line.getAttribute('aria-label')).toContain('ملغاة');
  });
});
