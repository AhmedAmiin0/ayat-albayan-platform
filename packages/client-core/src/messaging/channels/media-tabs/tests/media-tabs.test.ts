import type { ChannelMediaPage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { channelMediaKeys } from '../media-tabs.keys';
import { channelMediaPages, hasChannelMedia } from '../media-tabs.query-options';

const ST = 's1';
const AT = '2026-12-16T10:00:00.000Z';
const page: ChannelMediaPage = { groups: [], next_before: AT, server_now: AT };

describe('saved media query options', () => {
  const ref = { audience: 'teacher' as const, studentId: ST };

  it('keys sit under the chat key, per tab and grouping', () => {
    expect(channelMediaKeys.tab(ref, 'links', 'by_lesson')).toEqual([
      ...['channel', 'teacher', ST, 'media'],
      ...['links', 'by_lesson'],
    ]);
  });

  it('the teacher asks by student id; the next page starts before the cursor', async () => {
    const api = answeringCall(page);
    const o = channelMediaPages(api.call, { ref, tab: 'photos', group: 'by_date', tz: 'UTC' });
    await expect(o.queryFn({ pageParam: AT })).resolves.toEqual(page);
    const [read] = api.reads();
    expect(read?.path).toBe(
      `/teachers/me/channels/${ST}/media?tab=photos&group=by_date&tz=UTC&before=${encodeURIComponent(AT)}`,
    );
    expect([o.getNextPageParam(page), o.getNextPageParam({ ...page, next_before: null })]).toEqual([
      AT,
      undefined,
    ]);
  });

  it('the family asks on its portal path, the first page without a cursor', async () => {
    const api = answeringCall(page);
    const portal = { audience: 'portal' as const, studentId: ST };
    const ask = { ref: portal, tab: 'files' as const, group: 'by_date' as const, tz: 'UTC' };
    await channelMediaPages(api.call, ask).queryFn({ pageParam: undefined });
    expect(api.reads()[0]?.path).toBe(
      `/portal/students/${ST}/channel/media?tab=files&group=by_date&tz=UTC`,
    );
  });

  it('staff chats have no saved media: never asked', async () => {
    const api = answeringCall(page);
    const admin = { audience: 'admin' as const, studentId: ST };
    const ask = { ref: admin, tab: 'files' as const, group: 'by_date' as const, tz: 'UTC' };
    const o = channelMediaPages(api.call, ask);
    expect([o.enabled, hasChannelMedia('admin'), hasChannelMedia('portal')]).toEqual([
      false,
      false,
      true,
    ]);
    await expect(o.queryFn({ pageParam: undefined })).rejects.toThrow('no_media');
    expect(api.reads()).toEqual([]);
  });
});
