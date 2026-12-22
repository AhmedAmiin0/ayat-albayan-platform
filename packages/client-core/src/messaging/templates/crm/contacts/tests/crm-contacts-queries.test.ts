import { describe, expect, it, vi } from 'vitest';
import { crmContactsKeys as keys } from '../crm-contacts.keys';
import { crmContactsCatalogMutations, crmContactsMutations } from '../crm-contacts.mutations';
import {
  crmContactPeopleQuery,
  crmContactQuery,
  crmContactsListQuery,
  crmContactsPageQuery,
} from '../crm-contacts.query-options';
import type { CrmContactsCalls, CrmContactsCatalogCalls } from '../crm-contacts-api.types';

const A = 'a1000000-0000-4000-8000-000000000001';
const B = 'b1000000-0000-4000-8000-000000000002';
const filter = { view: 'all', limit: 25 } as const;
const page = { items: [], next_cursor: 'n1', server_now: '2026-12-29T08:00:00Z' };

describe('the contacts key factory', () => {
  it('keeps every read under one root, a person under the people root', () => {
    for (const k of [keys.lists(), keys.counts(), keys.one(A), keys.tags(), keys.views()])
      expect(k.slice(0, 2)).toEqual(['crm', 'contacts']);
    expect(keys.list(filter).slice(0, 4)).toEqual(keys.lists());
    expect(keys.one(A).slice(0, 3)).toEqual(keys.lists().slice(0, 3));
  });

  it('keeps every contact page under one details root', () => {
    expect(keys.one(A).slice(0, 4)).toEqual(keys.details());
    expect(keys.one(B).slice(0, 4)).toEqual(keys.details());
    expect(keys.details()).not.toEqual(keys.lists());
  });
});

describe('the contacts reads', () => {
  it('a web page keys its cursor, so going back reads the cache', async () => {
    const list = vi.fn().mockResolvedValue(page);
    const first = crmContactsPageQuery({ list }, { filter, cursor: undefined });
    const next = crmContactsPageQuery({ list }, { filter, cursor: 'n1' });
    expect(first.queryKey).not.toEqual(next.queryKey);
    await next.queryFn();
    expect(list).toHaveBeenCalledWith({ ...filter, cursor: 'n1' });
  });

  it('the phone list pages until next_cursor is null', async () => {
    const list = vi.fn().mockResolvedValue(page);
    const q = crmContactsListQuery({ list }, filter);
    await q.queryFn({ pageParam: undefined });
    expect(q.getNextPageParam(page)).toBe('n1');
    expect(q.getNextPageParam({ ...page, next_cursor: null })).toBeUndefined();
  });

  it('one contact reads by id under its own key', async () => {
    const one = vi.fn().mockResolvedValue({});
    const q = crmContactQuery({ one }, A);
    expect(q.queryKey).toEqual(keys.one(A));
    await q.queryFn();
    expect(one).toHaveBeenCalledWith(A);
  });

  it('the people to own a contact read once, outside the persons root', async () => {
    const people = vi.fn().mockResolvedValue({ items: [] });
    const q = crmContactPeopleQuery({ people });
    expect(q.queryKey).toEqual(keys.owners());
    expect(q.queryKey.slice(0, 3)).not.toEqual(keys.lists().slice(0, 3));
    await q.queryFn();
    expect(people).toHaveBeenCalledWith();
  });
});

describe('the contacts writes name what they make stale', () => {
  const calls = new Proxy({}, { get: () => vi.fn() }) as unknown as CrmContactsCalls;
  const m = crmContactsMutations(calls);

  it('a bulk tag refreshes each person, the lists and the tags', () => {
    const stale = m.bulkTag.staleKeys({ ids: [A, B], tag_id: A });
    expect(stale).toEqual(expect.arrayContaining([keys.one(A), keys.one(B), keys.tags()]));
  });

  it('a merge refreshes both people', () => {
    const stale = m.merge.staleKeys({ kept_id: A, merged_id: B });
    expect(stale).toEqual(expect.arrayContaining([keys.one(A), keys.one(B), keys.counts()]));
  });

  it('a saved view touches only the views', () => {
    const catalog = new Proxy({}, { get: () => vi.fn() }) as unknown as CrmContactsCatalogCalls;
    expect(
      crmContactsCatalogMutations(catalog).addView.staleKeys({
        name: 'x',
        filters: { view: 'all' },
      }),
    ).toEqual([keys.views()]);
  });
});
