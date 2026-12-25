import { describe, expect, it } from 'vitest';
import { CRM_BROADCASTS_LIVE_EVENT, crmBroadcastsKeys as keys, crmBroadcastsStaleKeys } from '..';
import { CRM_LIVE_JOINED } from '../../contacts';

const ID = 'b7500000-0000-4000-8000-000000000001';

describe('the campaigns live map (rule 20)', () => {
  it('has its own event name on the staff topic', () => {
    expect(CRM_BROADCASTS_LIVE_EVENT).toBe('crm_broadcasts_changed');
  });

  it('broadcast.updated repaints the lists, that campaign and its people', () => {
    const payload = { kind: 'broadcast.updated', payload: { broadcast_id: ID } };
    expect(crmBroadcastsStaleKeys(payload)).toEqual([keys.lists(), keys.one(ID), keys.people(ID)]);
  });

  it('a malformed payload or another kind refreshes nothing', () => {
    expect(crmBroadcastsStaleKeys({ kind: 'broadcast.updated', payload: {} })).toEqual([]);
    expect(
      crmBroadcastsStaleKeys({ kind: 'contact.updated', payload: { contact_id: ID } }),
    ).toEqual([]);
    expect(crmBroadcastsStaleKeys('nonsense')).toEqual([]);
  });

  it('a rejoin refreshes every campaign read', () => {
    expect(crmBroadcastsStaleKeys(CRM_LIVE_JOINED)).toEqual([keys.all()]);
  });

  it('every key sits under one root', () => {
    for (const key of [
      keys.lists(),
      keys.list({}),
      keys.one(ID),
      keys.people(ID),
      keys.templates(),
    ])
      expect(key.slice(0, 2)).toEqual(keys.all());
  });
});
