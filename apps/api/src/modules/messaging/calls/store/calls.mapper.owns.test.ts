import { describe, expect, it } from 'vitest';
import { ownsCall } from './calls.mapper';

const ME = 'a0000000-0000-4000-8000-000000000001';
const OTHER = 'a0000000-0000-4000-8000-000000000002';

describe('ownsCall', () => {
  it('an outbound call belongs only to the staff member who started it', () => {
    const call = { direction: 'outbound', accepted_by: ME, status: 'ringing' } as const;
    expect(ownsCall({ ...call, created_by: ME }, ME)).toBe(true);
    expect(ownsCall({ ...call, created_by: OTHER }, ME)).toBe(false);
  });

  it('an inbound call belongs to whoever answered it', () => {
    const call = { direction: 'inbound', created_by: null, status: 'accepted' } as const;
    expect(ownsCall({ ...call, accepted_by: ME }, ME)).toBe(true);
    expect(ownsCall({ ...call, accepted_by: OTHER }, ME)).toBe(false);
  });

  it('a ringing inbound call belongs to anyone', () => {
    const call = { direction: 'inbound', created_by: null, accepted_by: OTHER } as const;
    expect(ownsCall({ ...call, status: 'ringing' }, ME)).toBe(true);
  });
});
