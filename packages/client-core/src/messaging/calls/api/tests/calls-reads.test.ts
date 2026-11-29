import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { callReads } from '../calls-api';

const PHONE = '+966501234567';
const paths = (api: ReturnType<typeof answeringCall>) => api.reads().map((r) => r.path);

describe('callReads, one call per read route', () => {
  it('reads the config and a number permission on their paths', async () => {
    const config = { enabled: false, available: false, canCall: false, iceServers: [] };
    const api = answeringCall(config);
    await expect(callReads(api.call).config()).resolves.toEqual(config);
    const permission = { state: 'granted', expires_at: null };
    api.answer('GET', '/calls/permission/%2B966501234567', permission);
    await expect(callReads(api.call).permission(PHONE)).resolves.toEqual(permission);
    expect(paths(api)).toEqual(['/calls/config', '/calls/permission/%2B966501234567']);
  });

  it('reads the active calls and the log with the query it is given', async () => {
    const api = answeringCall([]);
    await expect(callReads(api.call).active()).resolves.toEqual([]);
    await callReads(api.call).list({ phone: PHONE, limit: 50 });
    await callReads(api.call).list({ limit: 100 });
    expect(paths(api)).toEqual([
      '/calls/active',
      '/calls?phone=%2B966501234567&limit=50',
      '/calls?limit=100',
    ]);
  });
});
