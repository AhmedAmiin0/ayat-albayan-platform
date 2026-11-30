import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { scheduleRuleCalls } from './schedule-rules-api';

const SUMMARY = { rules: 3, inserted: 5, failed: 0, ended: 0 };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('schedule rule calls (R-SCH-02)', () => {
  it('POSTs the refresh with no body and answers the pass counts', async () => {
    const { client, request } = clientAnswering(SUMMARY);
    await expect(scheduleRuleCalls(client).refresh()).resolves.toEqual(SUMMARY);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: '/schedule-rules/refresh' }),
    );
  });

  it('throws bad_response for an answer without its counts', async () => {
    const { client } = clientAnswering({ rules: 3 });
    const failure = await scheduleRuleCalls(client)
      .refresh()
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
