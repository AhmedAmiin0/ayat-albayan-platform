import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { settingsMetaCalls } from '..';

const entry = {
  updatedAt: '2026-11-27T10:00:00+00:00',
  updatedBy: null,
  updatedByName: null,
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('settings meta calls', () => {
  it('reads who changed each row on the path of today', async () => {
    const { client, request } = clientAnswering({ meta: { a: entry } });
    await expect(settingsMetaCalls(client).view()).resolves.toEqual({ meta: { a: entry } });
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/config/meta' }));
  });

  it('refuses an answer outside the shared schema', async () => {
    const { client } = clientAnswering({ meta: { a: { ...entry, updatedAt: 'T' } } });
    await expect(settingsMetaCalls(client).view()).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
  });
});
