import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const OTHER = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const AT = '2027-01-02T08:00:00.000+00:00';

const parsed = (kind: string, payload: Record<string, unknown>) =>
  parseDomainEvent({ id: ID, kind, payload, occurred_at: AT });

describe('the automations events (docs/77-crm-automations-plan, Contracts)', () => {
  it('are catalogued', () => {
    expect(EVENT_KINDS).toEqual(expect.arrayContaining(['message.received', 'automation.updated']));
  });

  it('carry ids only', () => {
    expect(parsed('message.received', { message_id: ID, conversation_id: OTHER }).ok).toBe(true);
    expect(parsed('automation.updated', { automation_id: ID }).ok).toBe(true);
  });

  it.each([
    ['message.received', { message_id: ID }],
    ['message.received', { message_id: ID, conversation_id: OTHER, body: 'سلام' }],
    ['automation.updated', { automation_id: 'x' }],
  ])('refuses %s with %o', (kind, payload) => {
    expect(parsed(kind, payload).ok).toBe(false);
  });
});
