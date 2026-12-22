import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { refreshCrmInbox } from '../../inbox/glue/crm-inbox-refresh';
import { crmInboxKeys } from '../../inbox/crm-inbox.keys';
import { crmContactsKeys as keys } from '../crm-contacts.keys';
import { CRM_LIVE_JOINED, crmContactsStaleKeys } from '../crm-contacts-live';

const A = 'a1000000-0000-4000-8000-000000000001';
const B = 'b1000000-0000-4000-8000-000000000002';
const T = 'c1000000-0000-4000-8000-000000000003';

describe('crmContactsStaleKeys: the one map from a contacts event to its stale reads', () => {
  it('an update refreshes the lists, the counts and that person', () => {
    expect(crmContactsStaleKeys({ kind: 'contact.updated', payload: { contact_id: A } })).toEqual([
      keys.lists(),
      keys.counts(),
      keys.one(A),
    ]);
  });

  it('a tag added or removed also refreshes the tags and their counts', () => {
    for (const kind of ['contact.tag_added', 'contact.tag_removed'])
      expect(crmContactsStaleKeys({ kind, payload: { contact_id: A, tag_id: T } })).toContainEqual(
        keys.tags(),
      );
  });

  it('a merge refreshes both people', () => {
    const stale = crmContactsStaleKeys({
      kind: 'contact.merged',
      payload: { contact_id: A, merged_id: B, by_id: T },
    });
    expect(stale).toContainEqual(keys.one(A));
    expect(stale).toContainEqual(keys.one(B));
  });

  it('a finished import refreshes the lists and that import', () => {
    const stale = crmContactsStaleKeys({
      kind: 'contact.import_finished',
      payload: { import_id: A },
    });
    expect(stale).toContainEqual(keys.import(A));
    expect(stale).toContainEqual(keys.lists());
  });

  it("a chat's new owner repaints the lists and every contact page (the contact's owner)", () => {
    expect(
      crmContactsStaleKeys({
        kind: 'conversation.assigned',
        payload: { conversation_id: A, assignee_id: B, by_id: B },
      }),
    ).toEqual([keys.lists(), keys.counts(), keys.details()]);
  });

  it("a chat's status or a new note refreshes the contact pages only", () => {
    for (const kind of ['conversation.status_changed', 'conversation.note_added'])
      expect(crmContactsStaleKeys({ kind, payload: { conversation_id: A } })).toEqual([
        keys.details(),
      ]);
  });

  it('a live channel that joins again refreshes every contacts read', () => {
    expect(crmContactsStaleKeys(CRM_LIVE_JOINED)).toEqual([keys.all()]);
  });

  it('refreshes nothing for an unknown kind or a malformed payload', () => {
    expect(crmContactsStaleKeys({ kind: 'nope', payload: {} })).toEqual([]);
    expect(crmContactsStaleKeys({ kind: 'contact.updated', payload: { contact_id: 'x' } })).toEqual(
      [],
    );
    expect(crmContactsStaleKeys(null)).toEqual([]);
  });
});

describe('refreshCrmInbox: one landing place for both maps', () => {
  it('a contacts event refreshes contacts keys and no inbox key', async () => {
    const client = new QueryClient();
    const spy = vi.spyOn(client, 'invalidateQueries');
    await refreshCrmInbox(client, { kind: 'contact.updated', payload: { contact_id: A } });
    const stale = spy.mock.calls.map(([f]) => f?.queryKey);
    expect(stale).toContainEqual(keys.one(A));
    expect(stale.some((k) => JSON.stringify(k).includes('"inbox"'))).toBe(false);
  });

  it('an inbox event keeps its inbox keys and adds the contacts lists', async () => {
    const client = new QueryClient();
    const spy = vi.spyOn(client, 'invalidateQueries');
    await refreshCrmInbox(client, {
      kind: 'conversation.assigned',
      payload: { conversation_id: A, assignee_id: null, by_id: B },
    });
    const stale = spy.mock.calls.map(([f]) => f?.queryKey);
    expect(stale).toContainEqual(crmInboxKeys.team());
    expect(stale).toContainEqual(keys.lists());
  });
});
