import { describe, expect, it } from 'vitest';
import {
  CHANNEL_MEDIA_PAGE_MAX,
  channelMediaCursorOf,
  channelMediaPageSchema,
  channelMediaQuerySchema,
} from '../channel-media-tabs.schemas';

const AT = '2026-12-16T10:00:00.000Z';
const ID = 'a1000000-0000-4000-8000-000000000001';
const EDGE = `${AT}~${ID}`;
const item = {
  ...{ id: 'm1', source: 'message', tab: 'photos', title: 'صورة.jpg', url: 'https://s/x' },
  ...{ mime: 'image/jpeg', size_bytes: 9, duration_ms: null, created_at: AT, lesson_id: null },
};

describe('the saved media query', () => {
  it('defaults: by date, UTC, a page of 30', () => {
    const q = channelMediaQuerySchema.parse({ tab: 'files' });
    expect(q).toEqual({ tab: 'files', group: 'by_date', tz: 'UTC', limit: 30 });
  });

  it('reads a cursor, a zone and a page size from the query string', () => {
    const raw = { tab: 'links', group: 'by_lesson', tz: 'Africa/Cairo', before: EDGE, limit: '5' };
    expect(channelMediaQuerySchema.parse(raw)).toEqual({
      ...{ ...raw, limit: 5 },
      before: { at: AT, id: ID },
    });
  });

  it('refuses an unknown tab, a bad zone, a page over the cap, a cursor without offset', () => {
    const bad = [
      { tab: 'videos' },
      { tab: 'photos', tz: 'Mars/Base' },
      { tab: 'photos', limit: String(CHANNEL_MEDIA_PAGE_MAX + 1) },
      { tab: 'photos', limit: '0' },
      { tab: 'photos', before: `2026-12-16T10:00:00~${ID}` },
      { tab: 'photos', before: AT },
      { tab: 'photos', before: `${AT}~m1` },
      { tab: 'photos', before: `${EDGE}~${ID}` },
    ];
    expect(bad.map((q) => channelMediaQuerySchema.safeParse(q).success)).toEqual(
      bad.map(() => false),
    );
  });
});

describe('the saved media cursor', () => {
  it('the page edge (instant and id) goes out as the next before and comes back the same', () => {
    const edge = { at: '2026-12-16T10:00:00.123456+00:00', id: ID };
    const raw = channelMediaCursorOf(edge);
    expect(channelMediaQuerySchema.parse({ tab: 'photos', before: raw }).before).toEqual(edge);
  });
});

describe('a saved media page as the apps read it', () => {
  const page = {
    groups: [{ key: 'd:2026-12-16', day: '2026-12-16', lesson: null, items: [item] }],
    next_before: EDGE,
    server_now: AT,
  };

  it('reads the answer as it is', () => {
    expect(channelMediaPageSchema.parse(page)).toEqual(page);
  });

  it('a newer source, a missing size or a broken lesson never fail the page', () => {
    const odd = { ...item, source: 'meeting', size_bytes: undefined };
    const group = { ...page.groups[0], items: [odd], lesson: { id: 'x' } };
    const parsed = channelMediaPageSchema.parse({ ...page, groups: [group] });
    const first = parsed.groups[0];
    expect([first?.items[0]?.source, first?.items[0]?.size_bytes, first?.lesson]).toEqual([
      'message',
      null,
      null,
    ]);
  });
});
