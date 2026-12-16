import type { ChannelMediaGroup, ChannelMediaPage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { mediaGroups } from '../media-groups';

const AT = '2026-12-16T10:00:00.000Z';
const item = (id: string) => ({
  ...{ id, source: 'message' as const, tab: 'photos' as const, title: id, url: null },
  ...{ mime: null, size_bytes: null, duration_ms: null, created_at: AT, lesson_id: null },
});
const group = (key: string, ids: string[]): ChannelMediaGroup => ({
  ...{ key, day: key, lesson: null },
  items: ids.map(item),
});
const page = (groups: ChannelMediaGroup[]): ChannelMediaPage => ({
  ...{ groups, next_before: null, server_now: AT },
});

describe('saved media groups across pages', () => {
  it('a group cut by a page is joined to its first part', () => {
    const pages = [
      page([group('a', ['1']), group('b', ['2'])]),
      page([group('b', ['3']), group('c', ['4'])]),
    ];
    expect(mediaGroups(pages).map((g) => [g.key, g.items.map((i) => i.id)])).toEqual([
      ['a', ['1']],
      ['b', ['2', '3']],
      ['c', ['4']],
    ]);
  });

  it('nothing loaded: no groups', () => {
    expect([mediaGroups(undefined), mediaGroups([])]).toEqual([[], []]);
  });
});
