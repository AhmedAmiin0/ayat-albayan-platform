import { describe, expect, it } from 'vitest';
import { loadEnv } from '@/config/env/env';
import { overlayNumber } from '@/modules/messaging/numbers/config/numbers.env';
import { withMetaApp } from '@/modules/messaging/numbers/meta-apps/store';
import { LEGACY_ENV, numberRow } from '@/modules/messaging/numbers/numbers.fakes';
import { linkedApps, META_APP_ID } from './meta-apps.fakes';

const ENV = loadEnv({ ...LEGACY_ENV, WA_ACCESS_TOKEN: 'legacy-token-fake' });
const linked = numberRow({ meta_app_id: META_APP_ID });
const overlay = (source: Parameters<typeof withMetaApp>[0]) =>
  overlayNumber(withMetaApp(source, linkedApps()), ENV);

describe('a linked number on the line config (docs/71 part 1)', () => {
  it("sends with the app's version, app id and token, and signs with its app secret", () => {
    const n = overlay({ row: linked, secrets: {} });
    expect(n.env).toEqual({
      base: 'http://localhost:4010',
      version: 'v23.0',
      phoneNumberId: '1000000001',
      wabaId: '2000000001',
      accessToken: 'app-token-fake',
      appId: '3000000009',
    });
    expect(n.appSecret).toBe('app-secret-fake');
    expect(n.verifyToken).toBe('app-verify-fake');
  });

  it("the number's own token, app secret and app id win over the app's", () => {
    const row = { ...linked, app_id: '3000000001' };
    const secrets = { access_token: 'own-token-fake', app_secret: 'own-secret-fake' };
    const n = overlay({ row, secrets });
    expect(n.env).toMatchObject({ accessToken: 'own-token-fake', appId: '3000000001' });
    expect(n.env).toMatchObject({ version: 'v23.0' });
    expect(n.appSecret).toBe('own-secret-fake');
  });

  it("an unlinked number is today's: WA_API_VERSION, its own token, no verify token", () => {
    const n = overlay({ row: numberRow(), secrets: { access_token: 'own-token-fake' } });
    expect(n.env).toMatchObject({ version: 'v21.0', accessToken: 'own-token-fake' });
    expect(n.env).not.toHaveProperty('appId');
    expect(n).not.toHaveProperty('verifyToken');
  });

  it('never borrows the legacy WA_ACCESS_TOKEN: a linked app without a token cannot send', () => {
    const apps = linkedApps({ secrets: {} });
    const n = overlayNumber(withMetaApp({ row: linked, secrets: {} }, apps), ENV);
    expect(n.env).toBeNull();
  });
});
