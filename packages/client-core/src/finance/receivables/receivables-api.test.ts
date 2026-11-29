import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../core/http';
import { receivablesCall } from './receivables-api';

const empty = { rows: [], totals: [], total: 0, currency: 'SAR', fx_missing: [] };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('receivablesCall', () => {
  it('reads GET /receivables', async () => {
    const { client, request } = clientAnswering(empty);
    await expect(receivablesCall(client)()).resolves.toEqual(empty);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/receivables' }));
  });

  it('refuses an answer without its totals', async () => {
    const { client } = clientAnswering({ rows: [] });
    const failure = await receivablesCall(client)().catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response', path: '/receivables' } });
  });
});
