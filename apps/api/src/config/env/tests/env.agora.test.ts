import { describe, expect, it } from 'vitest';
import { loadEnv } from '@/config/env/env';
import { agoraEnv } from '@/config/env/env.agora';

const BASE = { SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_SERVICE_ROLE_KEY: 'k' };
const AGORA = {
  AGORA_APP_ID: 'a'.repeat(32),
  AGORA_APP_CERTIFICATE: 'b'.repeat(32),
  AGORA_CUSTOMER_ID: 'customer',
  AGORA_CUSTOMER_SECRET: 'customer-secret',
  AGORA_WEBHOOK_SECRET: 'webhook-secret',
};

describe('env: Agora (docs/82, optional, all five or none)', () => {
  it('all five keys make the Agora project', () => {
    expect(agoraEnv(loadEnv({ ...BASE, ...AGORA }))).toEqual({
      appId: 'a'.repeat(32),
      appCertificate: 'b'.repeat(32),
      customerId: 'customer',
      customerSecret: 'customer-secret',
      webhookSecret: 'webhook-secret',
    });
  });

  it.each(Object.keys(AGORA))('without %s there is no Agora project', (key) => {
    expect(agoraEnv(loadEnv({ ...BASE, ...AGORA, [key]: ' ' }))).toBeNull();
  });

  it('none set: no Agora project, and the boot still succeeds', () => {
    expect(agoraEnv(loadEnv(BASE))).toBeNull();
  });

  it.each(['AGORA_APP_ID', 'AGORA_APP_CERTIFICATE'])(
    'a %s that is not 32 hex characters fails the boot',
    (key) => expect(() => loadEnv({ ...BASE, ...AGORA, [key]: 'not-hex' })).toThrow(),
  );
});
