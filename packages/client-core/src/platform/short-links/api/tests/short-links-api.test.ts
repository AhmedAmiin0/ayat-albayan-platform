import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { SHORT_LINKS_KEY, shortLinkQueries } from '../short-links-api';
import { detail, person } from '../../short-links.test-util';

const readPaths = (api: ReturnType<typeof answeringCall>) => api.reads().map((r) => r.path);

describe('short link reads', () => {
  it('lists with the filters in the key and the query string', async () => {
    const api = answeringCall({ rows: [detail], total: 1 });
    const q = shortLinkQueries(api.call).listQuery({
      status: 'active',
      search: 'لقاء',
      page: 2,
    });
    const filter = { status: 'active', search: 'لقاء', page: 2 };
    expect(q.queryKey).toEqual(['short-links', 'list', filter]);
    expect(q.queryKey.slice(0, 1)).toEqual(SHORT_LINKS_KEY);
    await expect(q.queryFn()).resolves.toMatchObject({ total: 1 });
    expect(readPaths(api)).toEqual([
      '/short-links?status=active&search=%D9%84%D9%82%D8%A7%D8%A1&page=2',
    ]);
  });

  it('reads one link under the same key', async () => {
    const api = answeringCall(detail);
    const q = shortLinkQueries(api.call).detailQuery('K7q2M9xT');
    expect(q.queryKey).toEqual(['short-links', 'K7q2M9xT']);
    await expect(q.queryFn()).resolves.toEqual(detail);
    expect(readPaths(api)).toEqual(['/short-links/K7q2M9xT']);
  });

  it('reads the rules under the same key, fresh again after a minute', async () => {
    const rules = { defaultDays: 7, purgeDays: 30, hosts: ['meet.google.com'] };
    const api = answeringCall(rules);
    const q = shortLinkQueries(api.call).rulesQuery;
    expect(q.queryKey).toEqual(['short-links', 'rules']);
    expect(q.staleTime).toBe(60_000);
    await expect(q.queryFn()).resolves.toEqual(rules);
    expect(readPaths(api)).toEqual(['/short-links/rules']);
  });

  it('rejects an answer that does not match the schema', async () => {
    const api = answeringCall({ rows: 'x' });
    await expect(shortLinkQueries(api.call).listQuery({}).queryFn()).rejects.toThrow();
  });

  it('searches people from two characters, trimmed', async () => {
    const api = answeringCall([person]);
    const { peopleQuery } = shortLinkQueries(api.call);
    expect(peopleQuery(' أ ').enabled).toBe(false);
    const q = peopleQuery(' أحمد ');
    expect(q.enabled).toBe(true);
    expect(q.queryKey).toEqual(['short-links', 'people', 'أحمد']);
    await expect(q.queryFn()).resolves.toEqual([person]);
    expect(readPaths(api)).toEqual([`/short-links/people?search=${encodeURIComponent('أحمد')}`]);
  });
});
