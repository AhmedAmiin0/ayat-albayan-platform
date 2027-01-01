import { describe, expect, it } from 'vitest';
import { layoutDay, layoutDays } from '../week-layout';
import type { WeekBlock } from '../week-layout.types';
import { riyadhItems } from '../testing/timed-item.builder';

const DATE = '2026-12-24';
const zone = 'Asia/Riyadh';

const shape = (blocks: WeekBlock<{ id: string }>[]) =>
  blocks.map((b) =>
    b.kind === 'lesson'
      ? [b.span.item.id, b.start, b.end, b.column, b.columns]
      : [`+${b.items.length}`, b.start, b.end, b.column, b.columns],
  );

describe('layoutDay', () => {
  it('lessons apart each take the whole column', () => {
    const items = riyadhItems(DATE, [
      ['09:00', 30],
      ['10:00', 30],
    ]);
    const day = layoutDay(items, { date: DATE, zone, maxColumns: 1 });
    expect(shape(day.blocks)).toEqual([
      ['l1', 540, 570, 0, 1],
      ['l2', 600, 630, 0, 1],
    ]);
    expect(day.count).toBe(2);
  });

  it('touching lessons do not overlap', () => {
    const items = riyadhItems(DATE, [
      ['09:00', 30],
      ['09:30', 30],
    ]);
    const day = layoutDay(items, { date: DATE, zone, maxColumns: 1 });
    expect(day.blocks.every((b) => b.kind === 'lesson')).toBe(true);
  });

  it('on the phone overlapping lessons become one block with their count', () => {
    const items = riyadhItems(DATE, [
      ['09:00', 30],
      ['09:15', 30],
      ['11:00', 30],
    ]);
    const day = layoutDay(items, { date: DATE, zone, maxColumns: 1 });
    expect(shape(day.blocks)).toEqual([
      ['+2', 540, 585, 0, 1],
      ['l3', 660, 690, 0, 1],
    ]);
    expect(day.count).toBe(3);
  });

  it('on the web up to three sit side by side', () => {
    const items = riyadhItems(DATE, [
      ['09:00', 60],
      ['09:00', 30],
      ['09:30', 30],
    ]);
    const day = layoutDay(items, { date: DATE, zone, maxColumns: 3 });
    expect(shape(day.blocks)).toEqual([
      ['l1', 540, 600, 0, 2],
      ['l2', 540, 570, 1, 2],
      ['l3', 570, 600, 1, 2],
    ]);
  });

  it('five at once on the web: two lessons, then one block of the other three', () => {
    const slots = Array.from({ length: 5 }, () => ['18:00', 30] as const);
    const day = layoutDay(riyadhItems(DATE, slots), { date: DATE, zone, maxColumns: 3 });
    expect(shape(day.blocks)).toEqual([
      ['l1', 1080, 1110, 0, 3],
      ['l2', 1080, 1110, 1, 3],
      ['+3', 1080, 1110, 2, 3],
    ]);
    const group = day.blocks.at(-1);
    expect(group?.kind === 'group' && group.items.map((i) => i.id)).toEqual(['l3', 'l4', 'l5']);
    expect(day.count).toBe(5);
  });

  it('a chain of overlaps on the phone is one block over the whole run', () => {
    const items = riyadhItems(DATE, [
      ['09:00', 30],
      ['09:20', 30],
      ['09:45', 30],
    ]);
    const day = layoutDay(items, { date: DATE, zone, maxColumns: 1 });
    expect(shape(day.blocks)).toEqual([['+3', 540, 615, 0, 1]]);
  });

  it('the busiest day of the brief: 21 lessons, up to 5 at once, every lesson kept', () => {
    const hours = ['09', '10', '11', '16', '17', '18', '19', '20', '21', '22', '23'];
    const slots = hours.flatMap((h, i) => {
      const n = [1, 1, 1, 2, 2, 5, 3, 2, 2, 1, 1][i] ?? 1;
      return Array.from({ length: n }, () => [`${h}:00`, 30] as const);
    });
    expect(slots).toHaveLength(21);
    const items = riyadhItems(DATE, slots);
    for (const maxColumns of [1, 3]) {
      const day = layoutDay(items, { date: DATE, zone, maxColumns });
      const kept = day.blocks.flatMap((b) => (b.kind === 'lesson' ? [b.span.item] : b.items));
      expect(kept).toHaveLength(21);
      expect(day.blocks.every((b) => b.column < maxColumns)).toBe(true);
    }
  });

  it('a lesson across midnight is placed on both days', () => {
    const items = riyadhItems(DATE, [['23:30', 60]]);
    const days = layoutDays(items, { dates: [DATE, '2026-12-25'], zone, maxColumns: 1 });
    expect(days.map((d) => shape(d.blocks))).toEqual([
      [['l1', 1410, 1440, 0, 1]],
      [['l1', 0, 30, 0, 1]],
    ]);
  });

  it('a start past the latest one drawn moves up, and the columns follow; the real one stays', () => {
    const items = riyadhItems(DATE, [
      ['22:45', 45],
      ['23:30', 25],
      ['23:55', 5],
    ]);
    const day = layoutDay(items, { date: DATE, zone, maxColumns: 2, latest: 1410 });
    expect(shape(day.blocks)).toEqual([
      ['l1', 1365, 1410, 0, 1],
      ['l2', 1410, 1435, 0, 2],
      ['l3', 1410, 1440, 1, 2],
    ]);
    expect(day.blocks.map((b) => b.span.start)).toEqual([1365, 1410, 1435]);
  });

  it('a zero column count still shows every lesson', () => {
    const items = riyadhItems(DATE, [
      ['09:00', 30],
      ['09:00', 30],
    ]);
    expect(shape(layoutDay(items, { date: DATE, zone, maxColumns: 0 }).blocks)).toEqual([
      ['+2', 540, 570, 0, 1],
    ]);
  });
});
