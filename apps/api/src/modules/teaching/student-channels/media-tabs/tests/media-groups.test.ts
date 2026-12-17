import type { ChannelMediaItem } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  groupItems,
  lessonFinder,
} from '@/modules/teaching/student-channels/media-tabs/media-groups';
import { at } from './media.builder';

const L1 = 'b1000000-0000-4000-8000-000000000001';
const L2 = 'b1000000-0000-4000-8000-000000000002';
const item = (id: string, createdAt: string, lessonId: string | null): ChannelMediaItem => ({
  ...{ id, source: 'message', tab: 'photos', title: id, url: null, mime: null },
  ...{ size_bytes: null, duration_ms: null, created_at: createdAt, lesson_id: lessonId },
});
const lessons = new Map([
  [L1, { id: L1, starts_at: at(0) }],
  [L2, { id: L2, starts_at: at(120) }],
]);

describe('saved media groups', () => {
  it('by date: one group per local day of the viewer, in page order', () => {
    const late = '2026-12-16T22:30:00.000Z';
    const groups = groupItems([item('a', late, null), item('b', at(5), null)], {
      ...{ group: 'by_date', tz: 'Africa/Cairo', lessons },
    });
    expect(groups.map((g) => [g.key, g.day, g.items.map((i) => i.id)])).toEqual([
      ['d:2026-12-17', '2026-12-17', ['a']],
      ['d:2026-12-16', '2026-12-16', ['b']],
    ]);
  });

  it('by lesson: one group per lesson with its start, the rest under no lesson', () => {
    const items = [item('a', at(130), L2), item('b', at(60), null), item('c', at(5), L1)];
    const extra = item('d', at(4), L2);
    const groups = groupItems([...items, extra], { group: 'by_lesson', tz: 'UTC', lessons });
    expect(groups.map((g) => [g.key, g.lesson?.id ?? null, g.items.map((i) => i.id)])).toEqual([
      [`l:${L2}`, L2, ['a', 'd']],
      ['l:none', null, ['b']],
      [`l:${L1}`, L1, ['c']],
    ]);
    expect(groups.every((g) => g.day === null)).toBe(true);
  });

  it('no items: no groups', () => {
    expect(groupItems([], { group: 'by_lesson', tz: 'UTC', lessons })).toEqual([]);
  });
});

describe('the lesson of a chat message', () => {
  const spans = [
    { id: L1, starts_at: at(0), ends_at: at(45) },
    { id: L2, starts_at: at(120), ends_at: at(165) },
  ];
  const find = lessonFinder(spans);

  it('the latest lesson whose window had opened (15 minutes before its start)', () => {
    expect(find(at(130))?.id).toBe(L2);
    expect(find(at(106))?.id).toBe(L2);
    expect(find(at(74))?.id).toBe(L1);
  });

  it('up to 30 minutes after its end, never later: «outside the lessons»', () => {
    expect(find(at(75))?.id).toBe(L1);
    expect(find(at(76))).toBeNull();
    expect(find(at(104))).toBeNull();
    expect(find(at(196))).toBeNull();
  });

  it('before every known lesson: none', () => {
    expect(find(at(-20))).toBeNull();
    expect(lessonFinder([])(at(5))).toBeNull();
  });
});
