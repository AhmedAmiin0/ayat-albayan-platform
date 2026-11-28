import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../core/http';
import { stripeFeatureCall } from './stripe-feature-api';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('stripeFeatureCall', () => {
  it('reads GET /stripe/feature', async () => {
    const { client, request } = clientAnswering({ stripe: true });
    await expect(stripeFeatureCall(client)()).resolves.toEqual({ stripe: true });
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/stripe/feature' }));
  });

  it('refuses an answer without the flag', async () => {
    const { client } = clientAnswering({});
    const failure = await stripeFeatureCall(client)().catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response', path: '/stripe/feature' } });
  });
});
