import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  newState,
  nonceHash,
  readState,
  stateKey,
} from '@/modules/platform/google-sync/oauth/oauth-state';
import { setup, stateOf } from './google-oauth.fakes';

const OWN = 'o'.repeat(32);
const KEY = 'service-key';

const useSecrets = (own: string): void => {
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', KEY);
  vi.stubEnv('GOOGLE_STATE_SECRET', own);
};
const opens = (state: string, secret: string): boolean =>
  readState({ state, key: stateKey(secret), now: Date.now() }) !== null;

afterEach(() => vi.unstubAllEnvs());

describe('GOOGLE_STATE_SECRET', () => {
  it('unset: the link is signed with the service key, as today', async () => {
    useSecrets('');
    const state = stateOf(await setup().svc.connectUrl('admin-1'));
    expect(opens(state, KEY)).toBe(true);
  });

  it('set: it alone signs the link, and the callback finishes that link once', async () => {
    useSecrets(OWN);
    const { svc } = setup();
    const state = stateOf(await svc.connectUrl('admin-1'));
    expect([opens(state, OWN), opens(state, KEY)]).toEqual([true, false]);
    expect(await svc.callback({ code: 'c', state })).toBe('connected');
    expect(await svc.callback({ code: 'c', state })).toBe('state');
  });

  it('a link begun with the service key is finished once after the secret is set', async () => {
    useSecrets('');
    const { svc } = setup();
    const state = stateOf(await svc.connectUrl('admin-1'));
    useSecrets(OWN);
    expect(await svc.callback({ code: 'c', state })).toBe('connected');
    expect(await svc.callback({ code: 'c', state })).toBe('state');
  });

  it('a link of a foreign key is refused, though its nonce is on file', async () => {
    useSecrets(OWN);
    const { svc, data } = setup();
    const link = newState({ userId: 'admin-1', key: stateKey('foreign'), now: Date.now() });
    const { nonce, expiresAt, state } = link;
    await data.account.setNonce({ hash: nonceHash(nonce), expiresAt });
    expect(await svc.callback({ code: 'c', state })).toBe('state');
    expect(data.account.consumeNonce).not.toHaveBeenCalled();
  });
});
