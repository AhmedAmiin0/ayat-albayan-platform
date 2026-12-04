import type { LayoutRectangle, ViewToken } from 'react-native';
import { CHIP_MARGIN } from '@ab/mobile-kit';
import { message } from '@/inbox/shared/thread-fixtures';
import { dayBand } from './day-band';
import { dayLabel } from '@/inbox/messages/days/day-label';
import type { DayRow } from '@/inbox/messages/days/day-separators';

const A = message({ id: 'a', body: 'a', created_at: '2026-09-29T10:00:00Z' });
const B = message({ id: 'b', body: 'b', created_at: '2026-10-02T08:00:00Z' });
const token = (item: DayRow, index: number): ViewToken<DayRow> => ({
  item,
  index,
  key: item.id,
  isViewable: true,
});
const box = (y: number, height: number): LayoutRectangle => ({ x: 0, y, width: 300, height });

function band() {
  const setCovered = jest.fn();
  return { setCovered, band: dayBand({ rows: [B, A], more: false, fontScale: 1 }, setCovered) };
}

test('nothing covers the floating day before the list has a size', () => {
  const { band: b, setCovered } = band();
  b.sync({ rows: [B, A], more: false, fontScale: 1 });
  expect(setCovered).toHaveBeenLastCalledWith(false);
});

test('viewable gives the topmost row on screen its day, and none for no rows', () => {
  const { band: b } = band();
  expect(b.viewable([token(B, 0), token(A, 1)])).toBe(dayLabel(A.created_at));
  expect(b.viewable([])).toBeNull();
});

test('every handler checks again', () => {
  const { band: b, setCovered } = band();
  b.layout(box(0, 600));
  b.frame('a', box(0, 40));
  b.frame('a', null);
  b.chip(box(0, 20 + 2 * CHIP_MARGIN));
  expect(setCovered).toHaveBeenCalledTimes(4);
});
