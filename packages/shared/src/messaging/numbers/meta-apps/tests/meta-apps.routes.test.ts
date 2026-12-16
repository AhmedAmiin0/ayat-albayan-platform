import { describe, expect, it } from 'vitest';
import { metaAppsRoutes as routes } from '..';
import { META_APP } from './meta-apps.fixtures';

const ID = META_APP.id;

describe('metaAppsRoutes', () => {
  it('serves the meta app paths under /admin/meta-apps', () => {
    const lines = Object.values(routes).map((r) => `${r.method} ${r.path}`);
    expect(lines).toEqual([
      'GET /admin/meta-apps',
      'POST /admin/meta-apps',
      'PATCH /admin/meta-apps/:id',
      'DELETE /admin/meta-apps/:id',
      'PUT /admin/meta-apps/:id/secrets/:name',
      'DELETE /admin/meta-apps/:id/secrets/:name',
      'POST /admin/meta-apps/:id/check',
    ]);
  });

  it('reads with settings.read and writes with numbers.manage', () => {
    expect(routes.list.permissions).toEqual(['settings.read']);
    const writes = Object.values(routes).filter((r) => r !== routes.list);
    expect(new Set(writes.flatMap((r) => r.permissions))).toEqual(new Set(['numbers.manage']));
  });

  it('drops any secret value from a view, keeping only has_ flags', () => {
    const leaked = { ...META_APP, access_token: 'EAAG-secret' };
    expect(routes.list.response.parse([leaked])).toEqual([META_APP]);
  });

  it('refuses a bad api version, id or label on create', () => {
    const ok = { label: 'App', app_id: '12', api_version: 'v23.0' };
    expect(routes.create.body.parse(ok)).toEqual({ ...ok, enabled: true });
    const bad = [
      { ...ok, api_version: '23.0' },
      { ...ok, api_version: 'v23' },
      { ...ok, app_id: 'a b' },
      { ...ok, label: '' },
      { ...ok, label: 'x'.repeat(61) },
    ];
    for (const b of bad) expect(routes.create.body.safeParse(b).success).toBe(false);
  });

  it('refuses an empty patch and an unknown secret name', () => {
    expect(routes.update.body.safeParse({}).success).toBe(false);
    expect(routes.update.body.parse({ enabled: false })).toEqual({ enabled: false });
    const params = routes.setSecret.params;
    expect(params.safeParse({ id: ID, name: 'evolution_token' }).success).toBe(false);
    expect(params.parse({ id: ID, name: 'verify_token' })).toEqual({
      id: ID,
      name: 'verify_token',
    });
  });

  it('parses a check with a never-expiring token and linked numbers', () => {
    const check = {
      server_now: '2026-12-16T10:00:00.000Z',
      token: {
        valid: true,
        type: 'SYSTEM_USER',
        expires_at: null,
        scopes: ['whatsapp_business_messaging'],
      },
      numbers: [
        {
          id: ID,
          label: 'Chat',
          enabled: true,
          ok: true,
          status: 'CONNECTED',
          quality_rating: 'GREEN',
        },
      ],
    };
    expect(routes.check.response.parse(check)).toEqual(check);
    expect(routes.check.response.parse({ ...check, token: null }).token).toBeNull();
  });
});
