import { describe, expect, it } from 'vitest';
import { livekitCloudEnv, livekitEnv, loadEnv } from '@/config/env/env';

const BASE = { SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_SERVICE_ROLE_KEY: 'k' };
const LK = { LIVEKIT_URL: 'wss://livekit.example.test', LIVEKIT_API_KEY: 'key', LIVEKIT_API_SECRET: 'secret' };

describe('env: LiveKit (optional, all three or none)', () => {
  it('boots without any LIVEKIT_* value; the classroom is then off', () => {
    expect(livekitEnv(loadEnv(BASE))).toBeNull();
    expect(livekitEnv(loadEnv({ ...BASE, LIVEKIT_URL: '', LIVEKIT_API_KEY: '', LIVEKIT_API_SECRET: '' }))).toBeNull();
  });

  it('is configured only when url, key and secret are all there', () => {
    expect(livekitEnv(loadEnv({ ...BASE, ...LK }))).toEqual({ url: LK.LIVEKIT_URL, apiKey: 'key', apiSecret: 'secret' });
    expect(livekitEnv(loadEnv({ ...BASE, ...LK, LIVEKIT_API_SECRET: '' }))).toBeNull();
    expect(livekitEnv(loadEnv({ ...BASE, LIVEKIT_API_KEY: 'key' }))).toBeNull();
  });

  it('a malformed LIVEKIT_URL fails the boot', () => {
    expect(() => loadEnv({ ...BASE, ...LK, LIVEKIT_URL: 'not a url' })).toThrow();
  });
});

describe('env: LiveKit Cloud (optional, all three or none)', () => {
  const CLOUD = {
    LIVEKIT_CLOUD_URL: 'wss://academy.livekit.cloud',
    LIVEKIT_CLOUD_API_KEY: 'cloud-key',
    LIVEKIT_CLOUD_API_SECRET: 'cloud-secret',
  };

  it('is off without its three values; our own server does not stand in for them', () => {
    expect(livekitCloudEnv(loadEnv({ ...BASE, ...LK }))).toBeNull();
    for (const key of Object.keys(CLOUD)) {
      expect(livekitCloudEnv(loadEnv({ ...BASE, ...CLOUD, [key]: '' }))).toBeNull();
    }
  });

  it('reads its own values, apart from our server', () => {
    const env = loadEnv({ ...BASE, ...LK, ...CLOUD });
    const cloud = { url: CLOUD.LIVEKIT_CLOUD_URL, apiKey: 'cloud-key', apiSecret: 'cloud-secret' };
    expect(livekitCloudEnv(env)).toEqual(cloud);
    expect(livekitEnv(env)?.url).toBe(LK.LIVEKIT_URL);
  });

  it('an address outside livekit.cloud fails the boot', () => {
    expect(() => loadEnv({ ...BASE, LIVEKIT_CLOUD_URL: 'wss://lk.example.test' })).toThrow();
  });
});
