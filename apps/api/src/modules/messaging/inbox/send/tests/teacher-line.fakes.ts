// Test fixtures for the teacher send line tests (test-only, excluded from the build).
import { vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { NUMBERS } from '@/modules/messaging/inbox/send/send-number.fakes';

export const NOW = new Date('2026-10-31T10:00:00Z');
export const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();
const old = hoursAgo(30);
export const closed = threadRow({ last_inbound_at: old, last_notifications_inbound_at: old });
export const notifOpen = threadRow({ last_notifications_inbound_at: hoursAgo(1) });
const LINES = {
  WA_API_BASE: 'http://wa-stub.test',
  WA_PHONE_NUMBER_ID: 'n-phone',
  WA_WABA_ID: 'n-waba',
  WA_ACCESS_TOKEN: 'meta-token-fake',
  WA_CHAT_PHONE_NUMBER_ID: 'c-phone',
  WA_CHAT_WABA_ID: 'c-waba',
  KAPSO_API_BASE: 'http://wa-stub.test/kapso',
  KAPSO_API_KEY: 'kapso-key-fake',
  WACRM_API_BASE: 'http://wa-stub.test/crm/api/v1',
  WACRM_API_KEY: 'crm-key-fake',
};
export const chatOn = (provider: 'meta' | 'kapso' | 'crm') => {
  for (const [k, v] of Object.entries({ ...LINES, WA_CHAT_PROVIDER: provider })) vi.stubEnv(k, v);
};
export const moduleMode = () => {
  chatOn('meta');
  vi.stubEnv('WA_CHAT_ACCESS_TOKEN', 'chat-token-fake');
  setNumbersOverlay({ values: {}, numberIds: { chat: 'num-chat' }, numbers: NUMBERS });
};
