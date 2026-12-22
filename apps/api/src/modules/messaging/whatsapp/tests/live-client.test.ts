import { afterEach, describe, expect, it, vi } from 'vitest';
import { setIntegrationOverlay } from '@/common/configuration/integrations/integration-overlay';
import { CrmWhatsappClient } from '@/modules/messaging/whatsapp/drivers/crm/crm.client';
import { LiveWhatsappClient } from '@/modules/messaging/whatsapp/live-client';
import { RECORDED, scriptedFetch } from '@/modules/messaging/whatsapp/whatsapp.fakes';

// Integration config in the database: a line's client reads its config per
// call, so a token or id the admin saves applies to the next send without a restart.

const LINE = { WA_PHONE_NUMBER_ID: 'p1', WA_WABA_ID: 'w1', WA_ACCESS_TOKEN: 'token-a' };

afterEach(() => {
  setIntegrationOverlay({});
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('LiveWhatsappClient', () => {
  it('unconfigured until the database supplies the line, then sends with it', async () => {
    vi.stubEnv('WA_API_BASE', 'http://127.0.0.1:4010');
    const f = scriptedFetch(RECORDED.sendOk);
    vi.stubGlobal('fetch', f.fetch);
    const client = new LiveWhatsappClient('notifications');
    expect(client.configured()).toBe(false);
    setIntegrationOverlay(LINE);
    expect(client.configured()).toBe(true);
    await client.sendText({ to: '+966551234567', text: 'السلام عليكم' });
    expect(f.requests[0]?.url).toBe('http://127.0.0.1:4010/v21.0/p1/messages');
    expect(f.requests[0]?.init.headers).toMatchObject({ authorization: 'Bearer token-a' });
  });

  it('a new token applies to the next call; the allow-list too', async () => {
    vi.stubEnv('WA_API_BASE', 'http://127.0.0.1:4010');
    const f = scriptedFetch(RECORDED.sendOk, RECORDED.sendOk);
    vi.stubGlobal('fetch', f.fetch);
    const client = new LiveWhatsappClient('notifications');
    setIntegrationOverlay(LINE);
    await client.sendText({ to: '+966551234567', text: 'a' });
    setIntegrationOverlay({ ...LINE, WA_ACCESS_TOKEN: 'token-b', WA_ALLOWED_RECIPIENTS: '+966551234567' });
    await client.sendText({ to: '+966551234567', text: 'b' });
    expect(f.requests[1]?.init.headers).toMatchObject({ authorization: 'Bearer token-b' });
    await expect(client.sendText({ to: '+201001234567', text: 'c' })).rejects.toThrow('recipient not allowed');
    expect(f.requests).toHaveLength(2);
  });

  it('a stored template list is asked of the driver as stored', async () => {
    vi.stubEnv('WA_PROVIDER', 'crm');
    vi.stubEnv('WACRM_API_BASE', 'http://127.0.0.1:4010/crm/api/v1');
    vi.stubEnv('WACRM_API_KEY', 'fake-crm-key');
    const list = vi.spyOn(CrmWhatsappClient.prototype, 'getTemplates').mockResolvedValue([]);
    await new LiveWhatsappClient('notifications').getTemplates('stored');
    expect(list).toHaveBeenCalledWith('stored');
  });

  it('the chat line reads the chat keys (and the token fallback)', () => {
    vi.stubEnv('WA_API_BASE', 'http://127.0.0.1:4010');
    const chat = new LiveWhatsappClient('chat');
    setIntegrationOverlay({ ...LINE, WA_CHAT_PHONE_NUMBER_ID: 'c1', WA_CHAT_WABA_ID: 'cw' });
    expect(chat.configured()).toBe(true);
    expect(chat.canUploadSamples()).toBe(false);
  });
});
