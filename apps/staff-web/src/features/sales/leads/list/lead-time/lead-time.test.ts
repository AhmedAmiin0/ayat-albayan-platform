import { describe, expect, it } from 'vitest';
import { leadRowTime } from './lead-time';

const ADDED = '2026-11-01T08:00:00.000Z';
const INBOUND = '2026-11-05T09:30:00.000Z';
const lead = (last_inbound_at: string | null) => ({ created_at: ADDED, last_inbound_at });

describe('the time a lead row shows follows its order (docs/65 UX-10)', () => {
  it('shows the last message under the default order', () => {
    expect(leadRowTime(lead(INBOUND), {})).toEqual({ at: INBOUND, kind: 'message' });
  });

  it('shows the last message when sorted by waiting time', () => {
    expect(leadRowTime(lead(INBOUND), { sort: 'last_inbound' })).toEqual({ at: INBOUND, kind: 'message' });
  });

  it('shows the added date when sorted by when it was added, either way', () => {
    expect(leadRowTime(lead(INBOUND), { sort: 'created_at', dir: 'desc' })).toEqual({ at: ADDED, kind: 'added' });
    expect(leadRowTime(lead(INBOUND), { sort: 'created_at' })).toEqual({ at: ADDED, kind: 'added' });
  });

  it('falls back to the added date for a lead that never wrote', () => {
    expect(leadRowTime(lead(null), {})).toEqual({ at: ADDED, kind: 'added' });
  });

  it('keeps the last message under a sort that names no time', () => {
    expect(leadRowTime(lead(INBOUND), { sort: 'name' })).toEqual({ at: INBOUND, kind: 'message' });
  });
});
