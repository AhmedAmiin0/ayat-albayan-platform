import type { OverviewTeacher } from '@ab/schedule';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderLeave } from '@/test/leave-harness';
import { T_FATMA } from '@/features/teaching/schedule/overview-fixture';
import { HOURS, RIYADH_DAYS } from '@/features/people/teachers/time-off/testing/leave.fixtures';
import type { BoardRow } from '@/features/teaching/schedule/overview';
import { DayBoard } from '@/features/teaching/schedule/grid/DayBoard';
import { TeacherCell } from '@/features/teaching/schedule/grid/TeacherCell';
import { WeekGrid } from '@/features/teaching/schedule/grid/WeekGrid';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const NOW = new Date('2027-01-17T09:00:00.000Z');
const OFF = {
  id: 'o1',
  starts_at: '2027-01-16T22:00:00.000Z',
  ends_at: '2027-01-19T22:00:00.000Z',
};
const away = (reason: string | null, span = OFF): OverviewTeacher => ({
  ...T_FATMA,
  tz: 'Africa/Cairo',
  time_off: [{ ...OFF, ...span, reason }],
});
const ROW: BoardRow = { teacher: away(null), days: new Map(), photo: null };
const BOARD = { now: NOW, onOpen: vi.fn() };
const WEEK = { week: '2027-01-16', today: '2027-01-17' };
const show = (reason: string | null, on = true) =>
  renderLeave(<TeacherCell teacher={away(reason)} now={NOW} />, { on });
const noteOf = (span: typeof HOURS, on: boolean) => {
  renderLeave(<TeacherCell teacher={away(null, { ...OFF, ...span })} now={NOW} />, { on });
  const word = on ? t.hr.standIn.web.inLeave : t.schedule.dayOff;
  return screen.getByText(new RegExp(`^${word} · `)).textContent;
};

describe('a teacher on leave in the schedule (docs/81 §5.11)', () => {
  it('says «on leave» and the days as they are for the teacher', () => {
    show(null);
    const note = screen.getByText(new RegExp(`^${t.hr.standIn.web.inLeave} · `));
    expect(note.textContent).toMatch(/17.*19/);
    expect(note.textContent).not.toMatch(/:00/);
    expect(note.textContent.split(' · ')).toHaveLength(2);
  });

  it('gives the reason only when the server sent it', () => {
    show('سفر');
    expect(screen.getByText(new RegExp(`^${t.hr.standIn.web.inLeave} · .* · سفر$`))).toBeTruthy();
  });

  it.each([
    ['the day board', <DayBoard key="d" day="2027-01-18" rows={[ROW]} {...BOARD} />],
    ['the week', <WeekGrid key="w" lessons={[]} teachers={[ROW.teacher]} {...WEEK} {...BOARD} />],
  ])('%s says it on the day itself too', (_, board) => {
    renderLeave(board);
    expect(screen.getAllByText(t.hr.standIn.web.inLeave)).not.toEqual([]);
    expect(screen.queryByText(t.schedule.dayOff)).toBeNull();
  });

  it('reads as before while the part is off', () => {
    show('سفر', false);
    expect(screen.getByText(new RegExp(`^${t.schedule.dayOff} · .* · سفر$`))).toBeTruthy();
    expect(screen.queryByText(new RegExp(t.hr.standIn.web.inLeave))).toBeNull();
  });
});

// The person reads in Riyadh; this browser is in UTC, the zone these texts had before the part.
describe('the days beside a teacher', () => {
  it('hours read in the zone of the reader', () => {
    expect(noteOf(HOURS, true)).toMatch(/24 يناير.*10:00 ص – .*2:00 م$/);
  });

  it('days typed in an office elsewhere read as those days', () => {
    expect(noteOf(RIYADH_DAYS, true)).toMatch(/17.*19 يناير$/);
  });

  it.each([
    ['hours', HOURS, 'الأحد، 24 يناير، 7:00 ص – الأحد، 24 يناير، 11:00 ص'],
    ['days', RIYADH_DAYS, 'السبت، 16 يناير، 9:00 م – الثلاثاء، 19 يناير، 9:00 م'],
  ])('%s are as before while the part is off', (_, span, text) => {
    expect(noteOf(span, false)).toBe(`${t.schedule.dayOff} · ${text}`);
  });
});
