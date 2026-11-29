import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../core/http';
import { startDateEditCall } from './start-date-edit-api';

const SUB = 'e5555555-5555-4555-8555-555555555555';

describe('startDateEditCall', () => {
  it('sends PATCH /subscriptions/:id/start-date with the day and reads the result', async () => {
    const result = { subscription_id: SUB, starts_on: '2026-11-01' };
    const request = vi.fn(async () => result);
    const client = callWith({ request });
    await expect(startDateEditCall(client)(SUB, '2026-11-01')).resolves.toEqual(result);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        path: `/subscriptions/${SUB}/start-date`,
        body: {
          startsOn: '2026-11-01',
        },
      }),
    );
  });
});
