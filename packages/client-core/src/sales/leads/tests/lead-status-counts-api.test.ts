import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { leadReadCalls } from '../leads-read-api';

const COUNTS = [{ status: 'new', n: 2 }];

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { client: callWith({ request }), request };
};

describe('lead status counts call', () => {
  it('reads the counts under the toolbar filters only', async () => {
    const { client, request } = clientAnswering(COUNTS);
    const counts = leadReadCalls(client).statusCounts({ source: 'referral', q: '0501' });
    await expect(counts).resolves.toEqual(COUNTS);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/leads/status-counts?source=referral&q=0501' }),
    );
  });

  it('throws bad_response for a count of a status the catalogue does not know', async () => {
    const { client } = clientAnswering([{ status: 'gone', n: 1 }]);
    const failure = await leadReadCalls(client)
      .statusCounts({})
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
