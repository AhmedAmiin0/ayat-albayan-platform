import { afterEach, describe, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import type { LineEnvs } from '@/config/env/env';
import { kapsoChatNumbers, kapsoNumberFor } from '@/modules/messaging/webhook/external/kapso-numbers';
import { KAPSO_NUMBER_ID, KAPSO_PHONE_ID, kapsoEnv, kapsoOverlay } from './external.fakes';

const meta = { base: 'http://localhost:4010', version: 'v21.0', phoneNumberId: 'meta-1', wabaId: 'w', accessToken: 't' };
const legacy = (lines: Partial<LineEnvs>) => () => ({ notifications: null, chat: null, ...lines });
const KAPSO_BASE = 'http://localhost:4010/kapso';
const KAPSO_KEYS = { KAPSO_API_BASE: KAPSO_BASE, KAPSO_API_KEY: 'fake-kapso-key' };
const CHAT_IDS = { WA_CHAT_PHONE_NUMBER_ID: KAPSO_PHONE_ID, WA_CHAT_WABA_ID: 'waba-1' };
const stub = (env: Record<string, string>) => {
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
};

afterEach(() => {
  setNumbersOverlay(null);
  vi.unstubAllEnvs();
});

describe('kapsoNumberFor / kapsoChatNumbers', () => {
  it('module mode: the numbers overlay row on Kapso, with its wa_numbers id', () => {
    kapsoOverlay();
    expect(kapsoNumberFor(KAPSO_PHONE_ID)).toEqual({ env: kapsoEnv(), line: 'chat', numberId: KAPSO_NUMBER_ID });
    expect(kapsoNumberFor('other')).toBeNull();
    expect(kapsoChatNumbers()).toEqual([{ env: kapsoEnv(), line: 'chat', numberId: KAPSO_NUMBER_ID }]);
  });

  it('module mode: a disabled number is not caught up; one without credentials is skipped', () => {
    kapsoOverlay({ enabled: false });
    expect(kapsoChatNumbers()).toEqual([]);
    kapsoOverlay({ env: meta });
    expect(kapsoNumberFor(KAPSO_PHONE_ID)).toBeNull();
    kapsoOverlay({ env: null });
    expect(kapsoChatNumbers()).toEqual([]);
  });

  it('legacy: kapsoNumberFor finds the line whose driver is Kapso, by phone_number_id', () => {
    const read = legacy({ chat: kapsoEnv(), notifications: meta });
    expect(kapsoNumberFor(KAPSO_PHONE_ID, read)).toEqual({ env: kapsoEnv(), line: 'chat' });
    expect(kapsoNumberFor('meta-1', read)).toBeNull();
  });
});

describe('kapsoChatNumbers while the chat line moves to Meta (Kapso stays subscribed)', () => {
  it.each(['kapso', 'meta'])('legacy, chat on %s: the chat number on Kapso keys', (provider) => {
    stub({ ...KAPSO_KEYS, ...CHAT_IDS, WA_CHAT_PROVIDER: provider, WA_CHAT_ACCESS_TOKEN: 't' });
    expect(kapsoChatNumbers()).toEqual([{ env: kapsoEnv(), line: 'chat' }]);
  });

  it('legacy: no Kapso key, or no chat line, covers nothing', () => {
    stub({ ...CHAT_IDS, KAPSO_API_BASE: KAPSO_BASE, KAPSO_API_KEY: '' });
    expect(kapsoChatNumbers()).toEqual([]);
    stub({ ...KAPSO_KEYS, WA_CHAT_PHONE_NUMBER_ID: '', WA_CHAT_WABA_ID: '' });
    expect(kapsoChatNumbers()).toEqual([]);
  });

  it('module mode: a chat number on meta is read through Kapso with its own ids', () => {
    stub(KAPSO_KEYS);
    kapsoOverlay({ env: { ...meta, phoneNumberId: KAPSO_PHONE_ID, wabaId: 'waba-1' } });
    const want = [{ env: kapsoEnv(), line: 'chat', numberId: KAPSO_NUMBER_ID }];
    expect(kapsoChatNumbers()).toEqual(want);
    vi.stubEnv('KAPSO_API_KEY', '');
    expect(kapsoChatNumbers()).toEqual([]);
  });
});
