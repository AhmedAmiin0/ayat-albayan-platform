import { afterEach, describe, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { lineEnvs, loadEnv } from '@/config/env/env';

const ENV = {
  WA_API_BASE: 'http://localhost:4010',
  WA_API_VERSION: 'v21.0',
  WA_PHONE_NUMBER_ID: 'env-p',
  WA_WABA_ID: 'env-w',
  WA_ACCESS_TOKEN: 'env-token-fake',
};
const MODULE_VALUES = {
  WA_PHONE_NUMBER_ID: 'num-p',
  WA_WABA_ID: 'num-w',
  WA_ACCESS_TOKEN: 'num-token-fake',
  WA_CHAT_PHONE_NUMBER_ID: 'chat-p',
  WA_CHAT_WABA_ID: 'chat-w',
  WA_CHAT_ACCESS_TOKEN: 'chat-token-fake',
};

afterEach(() => {
  setNumbersOverlay(null);
  vi.unstubAllEnvs();
});

const stubEnv = () => {
  for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
};

describe('module: a linked default number sends with its app version (docs/71 part 1)', () => {
  it('each role line uses its own version; a role without one keeps WA_API_VERSION', () => {
    stubEnv();
    setNumbersOverlay({ values: MODULE_VALUES, numberIds: {}, versions: { chat: 'v23.0' } });
    const lines = lineEnvs(loadEnv());
    expect(lines.chat).toMatchObject({ phoneNumberId: 'chat-p', version: 'v23.0' });
    expect(lines.notifications).toMatchObject({ phoneNumberId: 'num-p', version: 'v21.0' });
  });

  it('the notifications line takes its version too', () => {
    stubEnv();
    setNumbersOverlay({
      values: MODULE_VALUES,
      numberIds: {},
      versions: { notifications: 'v24.0' },
    });
    expect(lineEnvs(loadEnv()).notifications).toMatchObject({ version: 'v24.0' });
  });

  it('no versions in the overlay: every line keeps WA_API_VERSION', () => {
    stubEnv();
    setNumbersOverlay({ values: MODULE_VALUES, numberIds: {} });
    const lines = lineEnvs(loadEnv());
    expect(lines.notifications).toMatchObject({ version: 'v21.0' });
    expect(lines.chat).toMatchObject({ version: 'v21.0' });
  });
});

describe('legacy: unchanged', () => {
  it('no numbers overlay: the env version, and no versions on the config', () => {
    stubEnv();
    expect(lineEnvs(loadEnv()).notifications).toMatchObject({
      phoneNumberId: 'env-p',
      version: 'v21.0',
    });
    expect(loadEnv()).not.toHaveProperty('lineVersions');
  });
});
