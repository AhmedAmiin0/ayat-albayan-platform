import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setNumbersOverlay, type OverlayNumber } from '@/common/configuration/integrations/numbers-overlay';
import type { WhatsappEnv } from '@/config/env/env';
import type { SendGate } from '@/modules/messaging/whatsapp/gate/send-gate';
import type { MessageDispatch } from '@/modules/messaging/whatsapp/sender/message.dispatch';
import type { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';
import { messagingNumbers, routable } from '@/modules/messaging/whatsapp/numbers/number-route';
import type { NumberRoutes } from '@/modules/messaging/whatsapp/numbers/number-routes';
import { templateRow } from '@/modules/messaging/whatsapp/whatsapp.fakes';
import { CodeSend } from '@/modules/messaging/whatsapp/direct/code-send';

// Codes leave from the NOTIFICATIONS line, on any driver but Evolution (an unofficial number).
// The chat line is never a fallback: its Kapso account can run out of credit (HTTP 402).

type Provider = 'meta' | 'kapso' | 'crm' | 'evolution';

const ACCOUNT_CODE = templateRow({ key: 'account_code', category: 'authentication', status: 'approved', line: 'chat' });
const gate = { open: vi.fn() };
const queries = { approvedTemplates: vi.fn(), chatConfigured: true };
const dispatch = { ready: vi.fn(), send: vi.fn() };
const routes = {
  pass: vi.fn(async (numbers: readonly OverlayNumber[]) => ({
    pass: {
      numbers: messagingNumbers(numbers).map(routable),
      ruleNumbers: new Map(),
      approvals: new Map(),
      crm: new Set<string>(),
    },
    templates: [],
  })),
};
const make = () =>
  new CodeSend(
    gate as unknown as SendGate,
    queries as unknown as SenderRepo,
    dispatch as unknown as MessageDispatch,
    routes as unknown as NumberRoutes,
  );
const send = () => make().send({ phone: '+966500000001', code: '123456' });
const via = () => dispatch.send.mock.calls[0]?.[2];

interface NumberOver {
  purpose: 'chat' | 'notifications';
  provider?: Provider;
  enabled?: boolean;
}

function number(id: string, over: NumberOver): OverlayNumber {
  const env = over.provider && over.provider !== 'meta' ? ({ provider: over.provider } as unknown as WhatsappEnv) : ({} as WhatsappEnv);
  const enabled = over.enabled ?? true;
  return { id, label: id, purpose: over.purpose, phone_number_id: id, waba_id: null, enabled, is_default: true, fallback_rank: 0, created_at: '2026-10-01', env, appSecret: null };
}

beforeEach(() => {
  vi.clearAllMocks();
  queries.chatConfigured = true;
  gate.open.mockResolvedValue(true);
  queries.approvedTemplates.mockResolvedValue([ACCOUNT_CODE]);
  dispatch.ready.mockReturnValue(true);
  dispatch.send.mockResolvedValue({ waMessageId: 'wamid.c' });
});

afterEach(() => {
  vi.unstubAllEnvs();
  setNumbersOverlay(null);
});

describe('CodeSend — legacy lines: the notifications line only', () => {
  it.each(['crm', 'meta', 'kapso', ''])('notifications on %s: sent from there', async (p) => {
    vi.stubEnv('WA_PROVIDER', p);
    vi.stubEnv('WA_CHAT_PROVIDER', 'kapso');
    await expect(send()).resolves.toEqual({ status: 'sent' });
    expect(via()).toBe('notifications');
    expect(dispatch.ready).toHaveBeenCalledWith(
      expect.objectContaining({ template_key: 'account_code' }),
      'notifications',
    );
  });

  it('the catalog row on the chat line is sent from notifications all the same', async () => {
    await expect(send()).resolves.toEqual({ status: 'sent' });
    expect(via()).toBe('notifications');
  });

  it('no chat line does not matter', async () => {
    queries.chatConfigured = false;
    await expect(make().available()).resolves.toBe(true);
    await expect(send()).resolves.toEqual({ status: 'sent' });
  });

  it('an evolution notifications line is refused, never the chat line', async () => {
    vi.stubEnv('WA_PROVIDER', 'evolution');
    vi.stubEnv('WA_CHAT_PROVIDER', 'meta');
    await expect(make().available()).resolves.toBe(false);
    await expect(send()).resolves.toEqual({ status: 'unavailable' });
    expect(dispatch.send).not.toHaveBeenCalled();
  });

  it('the allow-list / client refusal (dispatch.ready) keeps it unsent', async () => {
    dispatch.ready.mockReturnValueOnce(false);
    await expect(send()).resolves.toEqual({ status: 'unavailable' });
    expect(dispatch.send).not.toHaveBeenCalled();
  });
});

describe('CodeSend — module mode: notifications numbers only', () => {
  const overlay = (numbers: OverlayNumber[]) =>
    setNumbersOverlay({ values: {}, numberIds: {}, numbers });

  it.each(['meta', 'kapso', 'crm'] as const)('an enabled %s number sends it', async (provider) => {
    const n1 = number('n1', { purpose: 'notifications', provider });
    overlay([number('c1', { purpose: 'chat' }), n1]);
    await expect(make().available()).resolves.toBe(true);
    await expect(send()).resolves.toEqual({ status: 'sent' });
    expect(via()).toEqual({ numberId: 'n1', line: 'notifications' });
  });

  it('an evolution notifications number is refused, even with an enabled chat number', async () => {
    const n1 = number('n1', { purpose: 'notifications', provider: 'evolution' });
    overlay([number('c1', { purpose: 'chat' }), n1]);
    await expect(send()).resolves.toEqual({ status: 'unavailable' });
    expect(dispatch.send).not.toHaveBeenCalled();
  });

  it('a disabled notifications number: unavailable', async () => {
    const n1 = number('n1', { purpose: 'notifications', enabled: false });
    overlay([number('c1', { purpose: 'chat' }), n1]);
    await expect(make().available()).resolves.toBe(false);
    await expect(send()).resolves.toEqual({ status: 'unavailable' });
    expect(dispatch.send).not.toHaveBeenCalled();
  });
});
