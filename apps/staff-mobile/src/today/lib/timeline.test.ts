import { cancelled, done, lesson, muscat, pending } from '@/today/testing/fixtures';
import { applyFilter, filterCounts, visibleLessons } from './timeline';

test('closed rows (cancelled, rescheduled, excused) are hidden; the rest sort by start', () => {
  const moved = lesson({ id: 'l-moved', status: 'rescheduled' });
  const excused = lesson({ id: 'l-excused', status: 'excused' });
  const byTeacher = lesson({ id: 'l-t', status: 'cancelled_by_teacher' });
  const out = visibleLessons([muscat, cancelled, pending, moved, done, excused, byTeacher]);
  expect(out.map((l) => l.id)).toEqual(['l-done', 'l-pending', 'l-muscat']);
});

test('summary counts come from the returned day; confirmed, late and no-show only count under all', () => {
  const late = lesson({ id: 'l-late', status: 'late' });
  const noShow = lesson({ id: 'l-ns', status: 'no_show' });
  expect(filterCounts([done, pending, muscat, late, noShow])).toEqual({
    all: 5,
    scheduled: 1,
    completed: 1,
  });
  expect(filterCounts([])).toEqual({ all: 0, scheduled: 0, completed: 0 });
});

test('a status filter keeps only that status; الكل keeps everything', () => {
  const day = [done, pending, muscat];
  expect(applyFilter(day, 'all')).toEqual(day);
  expect(applyFilter(day, 'scheduled')).toEqual([pending]);
  expect(applyFilter(day, 'completed')).toEqual([done]);
});
