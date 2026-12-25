import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from './event-listeners';

const AT = '2027-01-02T08:00:00.000Z';
const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';

describe('the campaigns event reaches its listeners (docs/77-crm-campaigns-plan)', () => {
  it('fans broadcast.updated out', async () => {
    const listeners = new EventListeners();
    const updated = vi.fn(() => Promise.resolve());
    listeners.register({ 'broadcast.updated': updated });
    const payload = { broadcast_id: ID };
    await listeners.handlers()['broadcast.updated']({
      id: ID,
      occurred_at: AT,
      kind: 'broadcast.updated',
      payload,
    });
    expect(updated).toHaveBeenCalledWith(expect.objectContaining({ payload }));
  });
});
