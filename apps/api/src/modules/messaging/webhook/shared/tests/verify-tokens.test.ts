import { afterEach, describe, expect, it } from 'vitest';
import {
  setNumbersOverlay,
  type OverlayNumber,
} from '@/common/configuration/integrations/numbers-overlay';
import { loadEnv } from '@/config/env/env';
import { liveWebhookConfig } from '@/modules/messaging/webhook/shared/webhook.config';

// docs/71 part 1: a number linked to a Meta app answers Meta's handshake with the app's token.

afterEach(() => setNumbersOverlay(null));

const number = (over: Partial<OverlayNumber>): OverlayNumber => ({
  id: 'n1',
  label: 'L',
  purpose: 'chat',
  phone_number_id: '1000000001',
  waba_id: null,
  enabled: true,
  is_default: false,
  fallback_rank: 100,
  created_at: '2026-12-16T00:00:00Z',
  env: null,
  appSecret: null,
  ...over,
});

describe('liveWebhookConfig.appVerifyTokens', () => {
  it('legacy (no overlay): none, so the handshake is exactly WA_VERIFY_TOKEN', () => {
    expect(liveWebhookConfig(() => loadEnv()).appVerifyTokens).toEqual([]);
  });

  it("module: each linked app's verify token once, read per access", () => {
    const config = liveWebhookConfig(() => loadEnv());
    const numbers = [
      number({ verifyToken: 'app-verify-fake' }),
      number({ id: 'n2', verifyToken: 'app-verify-fake' }),
      number({ id: 'n3' }),
    ];
    setNumbersOverlay({ values: {}, numberIds: {}, numbers });
    expect(config.appVerifyTokens).toEqual(['app-verify-fake']);
  });
});
