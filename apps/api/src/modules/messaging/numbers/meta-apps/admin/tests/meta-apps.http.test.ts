import { ConflictException } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { metaAppsApp } from './test-app';

type App = Awaited<ReturnType<typeof metaAppsApp>>;
const ID = '7a2d3b51-1c8f-4d30-8e2b-4f6c8daf2031';
const BODY = { label: 'App', app_id: '3000000009', api_version: 'v23.0' };

describe('meta apps routes (settings.read to read, numbers.manage to write)', () => {
  let t: App;
  beforeAll(async () => {
    t = await metaAppsApp();
  });
  afterAll(() => t.app.close());

  it('admin lists the apps', async () => {
    expect((await t.call({ method: 'GET', url: '/admin/meta-apps' })).statusCode).toBe(200);
  });

  it('teacher and sales are 403 on every route and nothing runs', async () => {
    const routes = [
      { method: 'GET', url: '/admin/meta-apps' },
      { method: 'POST', url: '/admin/meta-apps', body: BODY },
      { method: 'PATCH', url: `/admin/meta-apps/${ID}`, body: { label: 'x' } },
      { method: 'DELETE', url: `/admin/meta-apps/${ID}` },
      { method: 'PUT', url: `/admin/meta-apps/${ID}/secrets/access_token`, body: { value: 'f' } },
      { method: 'POST', url: `/admin/meta-apps/${ID}/check` },
    ] as const;
    for (const token of ['teacher', 'sales']) {
      for (const r of routes) expect((await t.call({ ...r, token })).statusCode).toBe(403);
    }
    const mocks = [t.apps.create, t.apps.update, t.apps.remove, t.apps.setSecret, t.checker.check];
    for (const m of mocks) expect(m).not.toHaveBeenCalled();
  });

  it('create: 201 with the parsed body (enabled defaults on); a bad version is 400', async () => {
    const res = await t.call({ method: 'POST', url: '/admin/meta-apps', body: BODY });
    expect(res.statusCode).toBe(201);
    expect(t.apps.create).toHaveBeenCalledWith({ ...BODY, enabled: true }, expect.any(String));
    const bad = { ...BODY, api_version: '23' };
    const refused = await t.call({ method: 'POST', url: '/admin/meta-apps', body: bad });
    expect(refused.statusCode).toBe(400);
  });

  it('delete: 204; a linked app is 409 meta_app_in_use', async () => {
    const url = `/admin/meta-apps/${ID}`;
    expect((await t.call({ method: 'DELETE', url })).statusCode).toBe(204);
    t.apps.remove.mockRejectedValueOnce(new ConflictException({ message: 'meta_app_in_use' }));
    const res = await t.call({ method: 'DELETE', url });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ message: 'meta_app_in_use' });
  });

  it('secrets: only the three names; the value goes to the service, a bad name is 400', async () => {
    const url = `/admin/meta-apps/${ID}/secrets`;
    const put = await t.call({ method: 'PUT', url: `${url}/verify_token`, body: { value: 'f' } });
    expect(put.statusCode).toBe(200);
    expect(t.apps.setSecret).toHaveBeenCalledWith(
      { id: ID, name: 'verify_token', value: 'f' },
      expect.any(String),
    );
    const bad = await t.call({
      method: 'PUT',
      url: `${url}/WA_ACCESS_TOKEN`,
      body: { value: 'f' },
    });
    expect(bad.statusCode).toBe(400);
    expect((await t.call({ method: 'DELETE', url: `${url}/app_secret` })).statusCode).toBe(200);
  });

  it('check: 200, run on the server clock for that app', async () => {
    const res = await t.call({ method: 'POST', url: `/admin/meta-apps/${ID}/check` });
    expect(res.statusCode).toBe(200);
    expect(t.checker.check).toHaveBeenCalledWith(ID, expect.any(Date));
  });
});
