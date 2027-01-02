import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LIVE_LIST_THROTTLE_MS } from '../../../../inbox/inbox-live';
import { CRM_LIVE_JOINED } from '../../contacts/crm-contacts-live';
import { refreshCrmInbox } from '../../inbox/glue/crm-inbox-refresh';
import { crmPipelineKeys as keys } from '../crm-pipeline.keys';
import { crmPipelineStaleKeys } from '../crm-pipeline-live';

const LEAD = 'e1000000-0000-4000-8000-000000000001';
const CHAT = 'c1000000-0000-4000-8000-000000000003';
const BY = 'a1000000-0000-4000-8000-000000000001';

const moved = { kind: 'lead.status_changed', payload: { lead_id: LEAD, from: 'new', to: 'lost' } };
const assigned = {
  kind: 'conversation.assigned',
  payload: { conversation_id: CHAT, assignee_id: BY, by_id: BY },
};

describe('crmPipelineStaleKeys', () => {
  it.each([moved, assigned])('$kind makes every pipeline read stale', (event) => {
    expect(crmPipelineStaleKeys(event)).toEqual([keys.all()]);
  });

  it.each([
    ['an unknown kind', { kind: 'deal.won', payload: { deal_id: LEAD } }],
    ['a malformed payload', { kind: 'lead.status_changed', payload: { lead_id: 'x' } }],
    ['no payload', { kind: 'lead.status_changed' }],
    ['a malformed deal event', { kind: 'deal.stage_changed', payload: { deal_id: 'x' } }],
  ])('refreshes nothing for %s', (_label, event) => {
    expect(crmPipelineStaleKeys(event)).toEqual([]);
  });

  it.each([
    { kind: 'deal.stage_changed', payload: { deal_id: LEAD, from: null, to: CHAT } },
    { kind: 'contact.updated', payload: { contact_id: LEAD } },
    { kind: 'contact.merged', payload: { contact_id: LEAD, merged_id: CHAT, by_id: BY } },
  ])('$kind makes only the deal reads stale', (event) => {
    expect(crmPipelineStaleKeys(event)).toEqual([keys.deals()]);
  });

  it('keeps the deal reads under the pipeline root', () => {
    expect(keys.deals().slice(0, 2)).toEqual(keys.all());
    expect(keys.dealBoard({ pipeline: undefined, owner: undefined }).slice(0, 3)).toEqual(
      keys.deals(),
    );
  });
});

describe('the pipeline keys inside refreshCrmInbox', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const watched = () => {
    const client = new QueryClient();
    const spy = vi.spyOn(client, 'invalidateQueries');
    return { client, stale: () => spy.mock.calls.map(([f]) => f?.queryKey) };
  };

  it('a burst of lead moves refreshes the pipeline at once, then once at the window end', async () => {
    const { client, stale } = watched();
    await refreshCrmInbox(client, moved);
    expect(stale()).toEqual([keys.all()]);
    await refreshCrmInbox(client, moved);
    await refreshCrmInbox(client, moved);
    expect(stale()).toEqual([keys.all()]);
    await vi.advanceTimersByTimeAsync(LIVE_LIST_THROTTLE_MS);
    expect(stale()).toEqual([keys.all(), keys.all()]);
  });

  it('the channel joining again makes every pipeline key stale at once', async () => {
    const { client, stale } = watched();
    await refreshCrmInbox(client, CRM_LIVE_JOINED);
    expect(stale()).toContainEqual(keys.all());
  });
});
