import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2026-12-24T08:00:00.000+00:00';
const KIND = 'work_item.failed';
const PAYLOAD = { item_id: 42, kind: 'report.paper', subject: ID };

const event = (payload: unknown) =>
  parseDomainEvent({ id: ID, kind: KIND, payload, occurred_at: AT });

describe('work_item.failed (finish_work, migration 20261231000100)', () => {
  it('is catalogued and names the item, its kind of work and what it was about', () => {
    expect(EVENT_KINDS).toContain(KIND);
    const parsed = event(PAYLOAD);
    expect(parsed.ok && parsed.event.payload).toEqual(PAYLOAD);
  });

  it.each([
    ['no item', { ...PAYLOAD, item_id: undefined }],
    ['an item that is no row number', { ...PAYLOAD, item_id: 0 }],
    ['no kind', { ...PAYLOAD, kind: '' }],
    ['an error text beside them (it may hold a name)', { ...PAYLOAD, error: 'x' }],
  ])('refuses %s', (_label, payload) => {
    expect(event(payload).ok).toBe(false);
  });
});
