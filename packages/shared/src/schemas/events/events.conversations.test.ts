import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const OTHER = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const AT = '2026-12-18T08:00:00.000+00:00';

const parsed = (kind: string, payload: Record<string, unknown>) =>
  parseDomainEvent({ id: ID, kind, payload, occurred_at: AT });

describe('the crm inbox events (docs/77-crm-inbox-plan Task 3)', () => {
  it('are catalogued', () => {
    expect(EVENT_KINDS).toEqual(
      expect.arrayContaining([
        'conversation.assigned',
        'conversation.status_changed',
        'conversation.note_added',
      ]),
    );
  });

  it.each([
    ['conversation.assigned', { conversation_id: ID, assignee_id: OTHER, by_id: OTHER }],
    ['conversation.assigned', { conversation_id: ID, assignee_id: null, by_id: OTHER }],
    ['conversation.status_changed', { conversation_id: ID, status: 'snoozed' }],
    ['conversation.note_added', { conversation_id: ID, note_id: OTHER }],
  ])('%s carries ids only: %j', (kind, payload) => {
    const event = parsed(kind, payload);
    expect(event.ok && event.event.payload).toEqual(payload);
  });

  // `md5(…)::uuid` in crm_inbox_tell and its like: seven in eight carry no uuid version or variant.
  it('takes an id the database made from a text, and still refuses what is no id', () => {
    const payload = { conversation_id: ID, assignee_id: OTHER, by_id: OTHER };
    const withId = (id: string) =>
      parseDomainEvent({ id, kind: 'conversation.assigned', payload, occurred_at: AT });
    expect(withId('d41d8cd9-8f00-b204-e980-0998ecf8427e').ok).toBe(true);
    expect(withId('00000000-0000-0000-0000-00000000000a').ok).toBe(true);
    expect(withId('d41d8cd98f00b204e9800998ecf8427').ok).toBe(false);
  });

  it.each([
    [
      'an assignment without who did it',
      'conversation.assigned',
      { conversation_id: ID, assignee_id: null },
    ],
    ['an unknown status', 'conversation.status_changed', { conversation_id: ID, status: 'gone' }],
    [
      'a note with its text',
      'conversation.note_added',
      { conversation_id: ID, note_id: OTHER, body: 'x' },
    ],
    [
      'a non-uuid chat',
      'conversation.note_added',
      { conversation_id: '+966598917071', note_id: OTHER },
    ],
  ])('refuses %s', (_label, kind, payload) => {
    expect(parsed(kind, payload).ok).toBe(false);
  });
});
