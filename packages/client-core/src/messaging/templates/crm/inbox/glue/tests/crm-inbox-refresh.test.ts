import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { crmInboxKeys } from '../../crm-inbox.keys';
import { invalidateKeys, refreshCrmInbox } from '../crm-inbox-refresh';

describe('refreshCrmInbox', () => {
  it('makes the keys an event names stale; a malformed payload none', async () => {
    const client = new QueryClient();
    const spy = vi.spyOn(client, 'invalidateQueries');
    await refreshCrmInbox(client, {
      kind: 'conversation.note_added',
      payload: { conversation_id: 'c1000000-0000-4000-8000-000000000001' },
    });
    const keys = spy.mock.calls.map(([f]) => f?.queryKey);
    expect(keys).toContainEqual(crmInboxKeys.notes('c1000000-0000-4000-8000-000000000001'));
    spy.mockClear();
    await refreshCrmInbox(client, { kind: 'nope' });
    expect(spy).not.toHaveBeenCalled();
    await invalidateKeys(client, [crmInboxKeys.team()]);
    expect(spy).toHaveBeenCalledWith({ queryKey: crmInboxKeys.team() });
  });
});
