import { describe, expect, it } from 'vitest';
import { meQueryOptions, pathKey } from '../../..';
import { answeringCall, parsedCall } from '../../http/testing/answering-call';

describe('meQueryOptions', () => {
  it('keys GET /auth/me by its path, so an ["auth"] invalidation reaches it', () => {
    const options = meQueryOptions(parsedCall().call);
    expect(options.queryKey).toEqual(pathKey('/auth/me'));
  });

  it('reads /auth/me through the given client', async () => {
    const api = answeringCall({ id: 'u1', role: 'admin' });
    await expect(meQueryOptions(api.call).queryFn()).resolves.toEqual({
      id: 'u1',
      role: 'admin',
    });
    expect(api.reads()).toEqual([{ method: 'GET', path: '/auth/me' }]);
  });

  it('passes a refusal on', async () => {
    const api = parsedCall();
    api.onRead(() => {
      throw new Error('401');
    });
    await expect(meQueryOptions(api.call).queryFn()).rejects.toThrow('401');
  });
});
