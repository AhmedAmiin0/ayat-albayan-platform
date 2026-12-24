import { describe, expect, it } from 'vitest';
import { livekitCloudEnv, loadEnv } from '@/config/env/env';

const BASE = { SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_SERVICE_ROLE_KEY: 'k' };
const CLOUD = {
  LIVEKIT_CLOUD_URL: 'wss://academy.livekit.cloud',
  LIVEKIT_CLOUD_API_KEY: 'APIcloud',
  LIVEKIT_CLOUD_API_SECRET: 'cloud-secret',
};

describe('env: LiveKit Cloud (docs/80, optional, all three or none)', () => {
  it('all three keys make the Cloud project', () => {
    expect(livekitCloudEnv(loadEnv({ ...BASE, ...CLOUD }))).toEqual({
      url: CLOUD.LIVEKIT_CLOUD_URL,
      apiKey: 'APIcloud',
      apiSecret: 'cloud-secret',
    });
  });

  it.each(Object.keys(CLOUD))('without %s there is no Cloud project', (key) => {
    expect(livekitCloudEnv(loadEnv({ ...BASE, ...CLOUD, [key]: '' }))).toBeNull();
  });

  it('none set: no Cloud project, and the boot still succeeds', () => {
    expect(livekitCloudEnv(loadEnv(BASE))).toBeNull();
  });

  it('a Cloud URL that is not wss://….livekit.cloud fails the boot', () => {
    expect(() =>
      loadEnv({ ...BASE, ...CLOUD, LIVEKIT_CLOUD_URL: 'wss://lk.example.test' }),
    ).toThrow();
  });
});
