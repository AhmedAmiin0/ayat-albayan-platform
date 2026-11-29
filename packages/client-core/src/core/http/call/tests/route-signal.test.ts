import { defineRoute } from '@ab/core';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { callWith } from '../../../..';
import { answeringCall } from '../../testing/answering-call';

const link = z.object({ code: z.string() });
const read = defineRoute({ method: 'GET', path: '/links', response: link });

function requestApi() {
  const api = answeringCall({ code: 'a' });
  return { call: callWith({ request: api.call }), api };
}

describe('a route read with the caller signal', () => {
  it('hands the signal to the read, so a dropped query drops its request', async () => {
    const { call, api } = requestApi();
    const abort = new AbortController();
    await expect(call({ route: read, signal: abort.signal })).resolves.toEqual({ code: 'a' });
    expect(api.requests()).toEqual([{ method: 'GET', path: '/links', signal: abort.signal }]);
  });

  it('reads with no signal when no signal is given', async () => {
    const request = vi.fn(async (): Promise<unknown> => ({ code: 'a' }));
    await callWith({ request })({ route: read });
    const asked = { method: 'GET', path: '/links', body: undefined };
    expect(request.mock.calls[0]).toStrictEqual([asked]);
  });

  it('hands the signal to a client that has its one request', async () => {
    const request = vi.fn(async (): Promise<unknown> => ({ code: 'b' }));
    const abort = new AbortController();
    await callWith({ request })({ route: read, signal: abort.signal });
    expect(request.mock.calls[0]).toEqual([
      { method: 'GET', path: '/links', body: undefined, signal: abort.signal },
    ]);
  });
});
