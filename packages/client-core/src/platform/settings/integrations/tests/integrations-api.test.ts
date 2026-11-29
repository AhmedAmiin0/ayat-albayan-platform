import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { integrationCalls } from '..';

const ITEM = {
  key: 'WA_WABA_ID',
  group: 'wa_notifications',
  secret: false,
  value: 'waba-1',
  set: true,
  source: 'db',
  updated_at: '2026-10-12T08:00:00Z',
};

describe('integration calls', () => {
  it('reads every key on the path of today', async () => {
    const api = answeringCall([ITEM]);
    await expect(integrationCalls(api.call).list()).resolves.toEqual([ITEM]);
    expect(api.reads()).toEqual([{ method: 'GET', path: '/settings/integrations' }]);
  });

  it('saves plain values, sets and clears a secret, and probes storage', async () => {
    const api = answeringCall([ITEM]);
    const calls = integrationCalls(api.call);
    await calls.saveValues({ values: { WA_WABA_ID: 'w2', FX_API_URL: null } });
    await calls.saveSecret({ key: 'WA_APP_SECRET', value: 'tok' });
    await calls.clearSecret('LIVEKIT_API_SECRET');
    const values = { values: { WA_WABA_ID: 'w2', FX_API_URL: null } };
    const secrets = '/settings/integrations/secrets';
    expect(api.writes().map(({ method, path, body }) => [method, path, body])).toEqual([
      ['PUT', '/settings/integrations', values],
      ['PUT', `${secrets}/WA_APP_SECRET`, { value: 'tok' }],
      ['DELETE', `${secrets}/LIVEKIT_API_SECRET`, undefined],
    ]);
  });

  it('probes storage and reads its round trip time', async () => {
    const api = answeringCall({ data: { ok: true, ms: 12 } });
    await expect(integrationCalls(api.call).probeStorage()).resolves.toEqual({
      data: { ok: true, ms: 12 },
    });
    expect(api.writes().map(({ method, path, body }) => [method, path, body])).toEqual([
      ['POST', '/settings/integrations/storage-probe', undefined],
    ]);
  });

  it('refuses an answer outside the shared schema', async () => {
    const api = answeringCall([{ ...ITEM, source: 'vault' }]);
    await expect(integrationCalls(api.call).list()).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
  });
});
