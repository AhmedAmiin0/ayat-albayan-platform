import { vi } from 'vitest';
import type { GoogleAlerts } from '@/modules/platform/google-sync/google-alerts';
import type { GoogleOAuth } from '@/modules/platform/google-sync/google-client.port';
import type { GoogleData } from '@/modules/platform/google-sync/google-data';
import type { GoogleRuntime } from '@/modules/platform/google-sync/google-runtime';
import { fakeData } from '@/modules/platform/google-sync/google-sync.fakes';
import { fakeFactory } from '@/modules/platform/google-sync/http/google-client.fake';
import type { GoogleAccountRepo } from '@/modules/platform/google-sync/oauth/google-account.repo';
import { GoogleConnection } from '@/modules/platform/google-sync/oauth/google-connection';
import {
  GoogleOAuthService,
  REQUIRED_SCOPES,
} from '@/modules/platform/google-sync/oauth/google-oauth.service';

const GRANTED = {
  refreshToken: 'fake-refresh',
  scopes: [...REQUIRED_SCOPES, 'openid'],
  accessToken: 'fake-access',
};

/** The service on fakes; the account keeps one nonce and gives it out once, as the table does. */
export function setup(exchange = vi.fn().mockResolvedValue(GRANTED)) {
  const data = fakeData();
  let stored = '';
  data.account.setNonce.mockImplementation(({ hash }: { hash: string }) => {
    stored = hash;
    return Promise.resolve();
  });
  data.account.consumeNonce.mockImplementation((hash: string) => {
    const ok = hash === stored;
    stored = '';
    return Promise.resolve(ok);
  });
  const oauth: GoogleOAuth = {
    authUrl: vi.fn(({ state }) => `https://stub.test/auth?state=${encodeURIComponent(state)}`),
    exchange,
    email: vi.fn().mockResolvedValue('academy@example.test'),
    revoke: vi.fn(),
  };
  const factory = fakeFactory(undefined, oauth);
  const connection = new GoogleConnection(data.account as unknown as GoogleAccountRepo, factory, {
    disconnected: vi.fn(),
  } as unknown as GoogleAlerts);
  const audit = { record: vi.fn() };
  const run = { connection, audit } as unknown as GoogleRuntime;
  const svc = new GoogleOAuthService(data as unknown as GoogleData, factory, run);
  return { svc, data, oauth, audit };
}

export const stateOf = (url: string): string => decodeURIComponent(url.split('state=')[1] ?? '');
