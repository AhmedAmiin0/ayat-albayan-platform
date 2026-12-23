import { describe, expect, it, vi } from 'vitest';
import { crmInboxKeys } from '../crm-inbox.keys';
import {
  crmInboxConversationQuery,
  crmInboxListQuery,
  crmInboxNotesQuery,
  crmInboxStateQuery,
  crmInboxTeamQuery,
} from '../crm-inbox.query-options';
import type { CrmInboxCalls } from '../crm-inbox-api.types';

const ID = 'c0000000-0000-4000-8000-0000000000c1';
const page = (next: string | null) => ({ items: [], next_cursor: next, server_now: '' });
const startsWith = (key: readonly unknown[], root: readonly unknown[]) =>
  root.every((part, i) => key[i] === part);

describe('crmInboxKeys: one key factory', () => {
  it('every read sits under the inbox root, a chat’s under its chat key', () => {
    for (const key of [crmInboxKeys.list({ tab: 'all', limit: 50 }), crmInboxKeys.team()])
      expect(startsWith(key, crmInboxKeys.all())).toBe(true);
    for (const key of [crmInboxKeys.state(ID), crmInboxKeys.notes(ID)])
      expect(startsWith(key, crmInboxKeys.chat(ID))).toBe(true);
    expect(startsWith(crmInboxKeys.list({ tab: 'mine', limit: 50 }), crmInboxKeys.lists())).toBe(
      true,
    );
  });

  it('preview keys stay apart from the viewer’s own and carry the role', () => {
    const own = crmInboxKeys.state(ID);
    const preview = crmInboxKeys.previewState({ as: 'sales', of: ID });
    expect(startsWith(preview, crmInboxKeys.previews())).toBe(true);
    expect(startsWith(preview, crmInboxKeys.chat(ID))).toBe(false);
    expect(preview).toContain('sales');
    expect(own).not.toEqual(preview);
  });
});

describe('the queryOptions, one per endpoint', () => {
  const calls: CrmInboxCalls = {
    ...({} as CrmInboxCalls),
    list: vi.fn(async () => page('next')),
    team: vi.fn(),
    state: vi.fn(),
    notes: vi.fn(),
  };

  it('the list is infinite: keyed by its filter, paged by the cursor, ends on null', async () => {
    const q = crmInboxListQuery(calls, { tab: 'all', limit: 50 });
    expect(q.queryKey).toEqual(crmInboxKeys.list({ tab: 'all', limit: 50 }));
    await q.queryFn({ pageParam: 'abc' });
    expect(calls.list).toHaveBeenCalledWith({ tab: 'all', limit: 50, cursor: 'abc' });
    expect(q.getNextPageParam(page('n2'))).toBe('n2');
    expect(q.getNextPageParam(page(null))).toBeUndefined();
    expect(q.staleTime).toBeGreaterThan(0);
  });

  it('a chat looked up by its thread refreshes with the lists; «none yet» is stale at once', () => {
    const q = crmInboxConversationQuery({ conversation: vi.fn() }, '+966500000001');
    expect(startsWith(q.queryKey, crmInboxKeys.lists())).toBe(true);
    expect(q.queryKey).toContain('+966500000001');
    const fresh = (conversation_id: string | null) =>
      q.staleTime({ state: { data: { conversation_id, server_now: '' } } });
    expect(fresh(ID)).toBeGreaterThan(0);
    expect(fresh(null)).toBe(0);
    expect(q.staleTime({ state: { data: undefined } })).toBe(0);
  });

  it('a preview list, state and notes read under the preview keys', () => {
    const list = crmInboxListQuery(calls, { tab: 'mine', limit: 50, as: 'sales' });
    expect(startsWith(list.queryKey, crmInboxKeys.previews())).toBe(true);
    expect(crmInboxStateQuery(calls, { id: ID, as: 'teacher' }).queryKey).toEqual(
      crmInboxKeys.previewState({ as: 'teacher', of: ID }),
    );
    expect(crmInboxNotesQuery(calls, { id: ID }).queryKey).toEqual(crmInboxKeys.notes(ID));
    expect(crmInboxTeamQuery(calls).queryKey).toEqual(crmInboxKeys.team());
  });
});
