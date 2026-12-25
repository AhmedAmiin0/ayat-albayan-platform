import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from './event-listeners';

const AT = '2027-01-02T08:00:00.000Z';
const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const OTHER = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';

describe('the automations events reach their listeners (docs/77-crm-automations-plan)', () => {
  it('fans message.received and automation.updated out', async () => {
    const listeners = new EventListeners();
    const received = vi.fn(() => Promise.resolve());
    const updated = vi.fn(() => Promise.resolve());
    listeners.register({ 'message.received': received, 'automation.updated': updated });
    const handlers = listeners.handlers();
    const payload = { message_id: ID, conversation_id: OTHER };
    await handlers['message.received']({
      id: ID,
      occurred_at: AT,
      kind: 'message.received',
      payload,
    });
    const auto = { automation_id: ID };
    await handlers['automation.updated']({
      id: ID,
      occurred_at: AT,
      kind: 'automation.updated',
      payload: auto,
    });
    expect(received).toHaveBeenCalledOnce();
    expect(updated).toHaveBeenCalledOnce();
  });
});
