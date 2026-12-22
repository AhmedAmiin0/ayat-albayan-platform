import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const OTHER = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const AT = '2026-12-29T08:00:00.000+00:00';

const parsed = (kind: string, payload: Record<string, unknown>) =>
  parseDomainEvent({ id: ID, kind, payload, occurred_at: AT });

describe('the crm contacts events (docs/77-crm-contacts-plan)', () => {
  it('are catalogued', () => {
    expect(EVENT_KINDS).toEqual(
      expect.arrayContaining([
        'contact.updated',
        'contact.tag_added',
        'contact.tag_removed',
        'contact.merged',
        'contact.import_finished',
      ]),
    );
  });

  it.each([
    ['contact.updated', { contact_id: ID }],
    ['contact.updated', { contact_id: ID, by_id: OTHER }],
    ['contact.tag_added', { contact_id: ID, tag_id: OTHER }],
    ['contact.tag_removed', { contact_id: ID, tag_id: OTHER, by_id: OTHER }],
    ['contact.merged', { contact_id: ID, merged_id: OTHER, by_id: OTHER }],
    ['contact.merged', { contact_id: ID, merged_id: OTHER, by_id: null }],
    ['contact.import_finished', { import_id: ID }],
  ])('%s carries ids only: %j', (kind, payload) => {
    const event = parsed(kind, payload);
    expect(event.ok && event.event.payload).toEqual(payload);
  });

  it('refuses personal data in a payload', () => {
    expect(parsed('contact.updated', { contact_id: ID, name: 'x' }).ok).toBe(false);
    expect(parsed('contact.tag_added', { contact_id: ID, tag_id: 'not-an-id' }).ok).toBe(false);
  });
});
