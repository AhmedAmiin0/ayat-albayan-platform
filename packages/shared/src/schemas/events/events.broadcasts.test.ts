import { describe, expect, it } from 'vitest';
import { EVENT_KINDS, parseDomainEvent } from './events.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const AT = '2027-01-02T08:00:00.000+00:00';

const parsed = (payload: Record<string, unknown>) =>
  parseDomainEvent({ id: ID, kind: 'broadcast.updated', payload, occurred_at: AT });

describe('the campaigns event (docs/77-crm-campaigns-plan, Job and events)', () => {
  it('is catalogued', () => {
    expect(EVENT_KINDS).toContain('broadcast.updated');
  });

  it('carries the campaign id only', () => {
    expect(parsed({ broadcast_id: ID }).ok).toBe(true);
    expect(parsed({ broadcast_id: ID, phone: '+966500071801' }).ok).toBe(false);
    expect(parsed({}).ok).toBe(false);
  });
});
