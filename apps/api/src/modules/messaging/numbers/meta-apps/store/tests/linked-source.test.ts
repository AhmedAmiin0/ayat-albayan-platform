import { describe, expect, it } from 'vitest';
import { numberRow } from '@/modules/messaging/numbers/numbers.fakes';
import { withMetaApp } from '@/modules/messaging/numbers/meta-apps/store/linked-source';
import { linkedApps, META_APP_ID } from './meta-apps.fakes';

const linked = numberRow({ meta_app_id: META_APP_ID });

describe('withMetaApp: a linked number reads its app (docs/71 part 1)', () => {
  it('takes the app id, app secret, token, verify token and version from the app', () => {
    expect(withMetaApp({ row: linked, secrets: {} }, linkedApps())).toEqual({
      row: { ...linked, app_id: '3000000009' },
      secrets: { access_token: 'app-token-fake', app_secret: 'app-secret-fake' },
      version: 'v23.0',
      verifyToken: 'app-verify-fake',
    });
  });

  it('a value saved on the number itself wins over the app', () => {
    const own = {
      row: { ...linked, app_id: '3000000001' },
      secrets: { access_token: 'own-token-fake' },
    };
    const out = withMetaApp(own, linkedApps());
    expect(out.row.app_id).toBe('3000000001');
    expect(out.secrets).toEqual({ access_token: 'own-token-fake', app_secret: 'app-secret-fake' });
  });

  it('an unlinked number, or one linked to an app not loaded (disabled), is unchanged', () => {
    const plain = { row: numberRow(), secrets: { access_token: 'own-token-fake' } };
    expect(withMetaApp(plain, linkedApps())).toBe(plain);
    const off = { row: linked, secrets: {} };
    expect(withMetaApp(off, new Map())).toBe(off);
  });

  it('an app without a verify token adds none', () => {
    const apps = linkedApps({ secrets: { access_token: 'app-token-fake' } });
    expect(withMetaApp({ row: linked, secrets: {} }, apps)).not.toHaveProperty('verifyToken');
  });
});
