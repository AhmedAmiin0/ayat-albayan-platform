import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { customConfigCalls } from '..';

const VIEW = {
  key: 'promo',
  value: 'hi',
  description: null,
  isPublic: true,
  updatedAt: '2026-10-05T00:00:00+00:00',
  updatedBy: null,
};

describe('custom config calls', () => {
  it('reads every entry on the path of today', async () => {
    const api = answeringCall([VIEW]);
    await expect(customConfigCalls(api.call).list()).resolves.toEqual([VIEW]);
    expect(api.reads()).toEqual([{ method: 'GET', path: '/config/custom' }]);
  });

  it('saves and deletes one entry by its key', async () => {
    const api = answeringCall(VIEW);
    const calls = customConfigCalls(api.call);
    await expect(calls.put({ key: 'promo', body: { value: 'hi' } })).resolves.toEqual(VIEW);
    const removed = '/config/custom/promo.banner';
    api.answer('DELETE', removed, undefined);
    await calls.remove('promo.banner');
    expect(api.writes().map(({ method, path, body }) => [method, path, body])).toEqual([
      ['PUT', '/config/custom/promo', { value: 'hi' }],
      ['DELETE', removed, undefined],
    ]);
  });

  it('refuses an answer outside the shared schema', async () => {
    const api = answeringCall([{ ...VIEW, updatedAt: 'yesterday' }]);
    await expect(customConfigCalls(api.call).list()).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
  });
});
