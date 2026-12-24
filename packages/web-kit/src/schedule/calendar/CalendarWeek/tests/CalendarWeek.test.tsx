import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { CalendarWeek } from '@ab/web-kit/schedule/calendar/CalendarWeek';
import {
  aLesson,
  fixtureEntry,
  fixtureWeek,
  type FixtureLesson,
} from '@ab/web-kit/schedule/calendar/testing/calendar.fixture';

const SUNDAY = '2026-10-04';
const NOW = '2026-10-04T15:30:00.000Z';

function draw(lessons: FixtureLesson[]) {
  const onLesson = vi.fn();
  const onDay = vi.fn();
  render(
    <CalendarWeek
      view={fixtureWeek(lessons, NOW)}
      entry={fixtureEntry}
      onLesson={onLesson}
      onDay={onDay}
    />,
  );
  return { onLesson, onDay };
}

const block = (name: string) => screen.getByRole('button', { name: new RegExp(name) });

describe('CalendarWeek', () => {
  it('draws seven day heads from Saturday, today marked, each opening its day', () => {
    const { onDay } = draw([aLesson({ id: 'A', date: SUNDAY, hour: 17 })]);
    const root = screen.getByTestId('calendar-week');
    const heads = within(root).getAllByRole('button', { name: /^افتح يوم/ });
    expect(heads).toHaveLength(7);
    expect(heads[0]?.getAttribute('aria-label')).toContain('السبت 3 أكتوبر');
    expect(heads[1]?.getAttribute('aria-current')).toBe('date');
    expect(heads[1]?.textContent).toContain(t.schedule.today);
    fireEvent.click(heads[2] as HTMLElement);
    expect(onDay).toHaveBeenCalledWith('2026-10-05');
  });

  it('a block speaks its students, teacher, day, time and status and opens its lesson', () => {
    const { onLesson } = draw([aLesson({ id: 'A', date: SUNDAY, hour: 17 })]);
    const a = block('Student A');
    expect(a.getAttribute('aria-label')).toBe(
      'Student A مع Teacher B، الأحد 4 أكتوبر 5:00 م، مؤكدة',
    );
    expect(a.textContent).toContain('مؤكدة');
    expect([a.style.top, a.style.height]).toEqual(['0%', '25%']);
    fireEvent.click(a);
    expect(onLesson).toHaveBeenCalledWith(expect.objectContaining({ id: 'A' }));
  });

  it('draws a line for now on today only', () => {
    draw([aLesson({ id: 'A', date: SUNDAY, hour: 17 })]);
    expect(screen.getAllByRole('img', { name: t.scheduleViews.now })).toHaveLength(1);
  });

  it('keeps one of three lessons at a time and groups the rest in a list that opens each', () => {
    const lessons = ['A', 'B', 'C'].map((id) => aLesson({ id, date: SUNDAY, hour: 17 }));
    const { onLesson } = draw(lessons);
    const group = screen.getByRole('button', { name: /^حلقتان، الأحد 4 أكتوبر/ });
    expect(group.textContent).toBe('+2');
    fireEvent.click(group);
    const list = screen.getByRole('dialog');
    expect(within(list).getAllByRole('button', { name: /Student/ })).toHaveLength(2);
    fireEvent.click(within(list).getByRole('button', { name: /Student C/ }));
    expect(onLesson).toHaveBeenCalledWith(expect.objectContaining({ id: 'C' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says on each day that a lesson crosses midnight', () => {
    draw([aLesson({ id: 'A', date: SUNDAY, hour: 23, minutes: 90 })]);
    const parts = screen.getAllByRole('button', { name: /Student A/ });
    expect(parts.map((p) => p.getAttribute('aria-label'))).toEqual([
      expect.stringContaining(t.scheduleViews.toNextDay),
      expect.stringContaining(t.scheduleViews.fromPrevDay),
    ]);
  });
});
