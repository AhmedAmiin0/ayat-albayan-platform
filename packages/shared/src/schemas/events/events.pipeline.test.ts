import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-30T08:00:00.000+00:00';

const parsed = (kind: string, payload: Record<string, unknown>) =>
  parseDomainEvent({ id: ID, kind, payload, occurred_at: AT });

describe('the crm pipeline events (docs/77-crm-pipeline-plan «Events»)', () => {
  it('is catalogued', () => {
    expect(EVENT_KINDS).toEqual(expect.arrayContaining(['lead.status_changed']));
  });

  it.each([
    [{ lead_id: ID, from: null, to: 'new' }],
    [{ lead_id: ID, from: 'new', to: 'contacted' }],
  ])('lead.status_changed carries ids and statuses only: %j', (payload) => {
    const event = parsed('lead.status_changed', payload);
    expect(event.ok && event.event.payload).toEqual(payload);
  });

  it.each([
    ['a name beside the id', { lead_id: ID, from: 'new', to: 'lost', name: 'x' }],
    ['an unknown status', { lead_id: ID, from: 'new', to: 'won' }],
    ['no from at all', { lead_id: ID, to: 'lost' }],
  ])('refuses %s', (_label, payload) => {
    expect(parsed('lead.status_changed', payload).ok).toBe(false);
  });
});
