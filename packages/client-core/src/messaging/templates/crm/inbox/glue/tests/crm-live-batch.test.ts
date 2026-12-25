import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LIVE_LIST_THROTTLE_MS } from '../../../../../inbox/inbox-live';
import { refreshCrmInbox } from '../crm-inbox-refresh';
import { crmInboxKeys } from '../../crm-inbox.keys';
import { crmContactsKeys as keys } from '../../../contacts/crm-contacts.keys';
import { CRM_LIVE_JOINED } from '../../../contacts/crm-contacts-live';
import { crmPipelineKeys } from '../../../pipeline/crm-pipeline.keys';

const A = 'a1000000-0000-4000-8000-000000000001';
const B = 'b1000000-0000-4000-8000-000000000002';
const C = 'c1000000-0000-4000-8000-000000000003';

const updated = (contact_id: string) => ({ kind: 'contact.updated', payload: { contact_id } });
const noted = { kind: 'conversation.note_added', payload: { conversation_id: C } };

function watched() {
  const client = new QueryClient();
  const spy = vi.spyOn(client, 'invalidateQueries');
  const stale = () => spy.mock.calls.map(([f]) => f?.queryKey);
  return { client, spy, stale };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('the contacts keys refresh at most once per LIVE_LIST_THROTTLE_MS', () => {
  it('a burst refreshes at once, then once more at the end with every key it named', async () => {
    const { client, spy, stale } = watched();
    await refreshCrmInbox(client, updated(A));
    expect(stale()).toContainEqual(keys.one(A));
    spy.mockClear();
    await refreshCrmInbox(client, updated(B));
    await refreshCrmInbox(client, updated(C));
    expect(spy).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(LIVE_LIST_THROTTLE_MS);
    expect(stale()).toEqual(expect.arrayContaining([keys.one(B), keys.one(C), keys.lists()]));
    expect(stale().filter((k) => JSON.stringify(k) === JSON.stringify(keys.lists()))).toHaveLength(
      1,
    );
  });

  it('the inbox keys of an event inside the window still go stale at once', async () => {
    const { client, spy, stale } = watched();
    await refreshCrmInbox(client, updated(A));
    spy.mockClear();
    await refreshCrmInbox(client, noted);
    expect(stale()).toEqual([crmInboxKeys.notes(C), crmInboxKeys.previews()]);
    await vi.advanceTimersByTimeAsync(LIVE_LIST_THROTTLE_MS);
    expect(stale()).toContainEqual(keys.details());
  });

  it('each app client keeps its own window', async () => {
    const one = watched();
    const two = watched();
    await refreshCrmInbox(one.client, updated(A));
    await refreshCrmInbox(two.client, updated(B));
    expect(two.stale()).toContainEqual(keys.one(B));
  });

  it('the channel joining again refreshes every contacts and pipeline read at once', async () => {
    const { client, spy, stale } = watched();
    await refreshCrmInbox(client, updated(A));
    spy.mockClear();
    await refreshCrmInbox(client, CRM_LIVE_JOINED);
    expect(stale()).toEqual([keys.all(), crmPipelineKeys.all()]);
  });
});
