import { afterEach, describe, expect, it, vi } from 'vitest';
import { setIntegrationOverlay } from '@/common/configuration/integrations/integration-overlay';
import { LiveWhatsappClient } from '@/modules/messaging/whatsapp/live-client';

// A chat file by uploaded media id follows the line's current driver, like every other call.

const LINE = { WA_PHONE_NUMBER_ID: 'p1', WA_WABA_ID: 'w1', WA_ACCESS_TOKEN: 'token-a' };
const KAPSO = { KAPSO_API_BASE: 'http://127.0.0.1:4010/kapso', KAPSO_API_KEY: 'key-a' };

afterEach(() => {
  setIntegrationOverlay({});
  vi.unstubAllEnvs();
});

describe('LiveWhatsappClient.files()', () => {
  it('a meta or kapso line uploads chat files; an unconfigured one (kapso without its key) has none', () => {
    vi.stubEnv('WA_API_BASE', 'http://127.0.0.1:4010');
    const client = new LiveWhatsappClient('notifications');
    setIntegrationOverlay({ ...LINE, ...KAPSO, WA_PROVIDER: 'kapso' });
    expect(client.files()).not.toBeNull();
    setIntegrationOverlay({ ...LINE, WA_PROVIDER: 'meta' });
    expect(client.files()).not.toBeNull();
    setIntegrationOverlay({ ...LINE, KAPSO_API_BASE: KAPSO.KAPSO_API_BASE, WA_PROVIDER: 'kapso' });
    expect(client.files()).toBeNull();
  });
});
