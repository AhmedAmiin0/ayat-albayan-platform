import { describe, expect, it } from 'vitest';
import { tokenTargets } from '@/modules/messaging/numbers/meta-apps/expiry/token-targets';
import { metaAppRow } from '@/modules/messaging/numbers/meta-apps/store/tests/meta-apps.fakes';

const APP = metaAppRow();
const LINKED = 'n0000000-0000-4000-8000-000000000001';
const PLAIN = 'n0000000-0000-4000-8000-000000000002';
const link = (id: string, meta_app_id: string | null) => ({
  id,
  label: `number ${id.slice(-1)}`,
  enabled: true,
  phone_number_id: '1',
  meta_app_id,
});

const input = {
  apps: [APP, metaAppRow({ id: 'no-token', label: 'Empty' })],
  appSecrets: new Map([[APP.id, { access_token: 'app-token-fake', app_secret: 's' }]]),
  numbers: [link(LINKED, APP.id), link(PLAIN, null), link('n-no-token', null)],
  numberTokens: new Map([
    [LINKED, 'own-token-1'],
    [PLAIN, 'own-token-2'],
  ]),
  integration: { token: 'integration-token-fake', version: 'v21.0' },
};

describe('tokenTargets: every token the platform stores', () => {
  it("each app token, each number's own token and the integration token, at their version", () => {
    expect(tokenTargets(input)).toEqual([
      {
        target: `app:${APP.id}`,
        kind: 'app',
        name: 'Academy app',
        version: 'v23.0',
        token: 'app-token-fake',
      },
      {
        target: `number:${LINKED}`,
        kind: 'number',
        name: 'number 1',
        version: 'v23.0',
        token: 'own-token-1',
      },
      {
        target: `number:${PLAIN}`,
        kind: 'number',
        name: 'number 2',
        version: 'v21.0',
        token: 'own-token-2',
      },
      {
        target: 'integration:WA_ACCESS_TOKEN',
        kind: 'integration',
        name: 'تكامل واتساب',
        version: 'v21.0',
        token: 'integration-token-fake',
      },
    ]);
  });

  it('no integration token: none for it', () => {
    const out = tokenTargets({ ...input, integration: { version: 'v21.0' } });
    expect(out.map((t) => t.target)).not.toContain('integration:WA_ACCESS_TOKEN');
  });
});
