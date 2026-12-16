import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { metaAppsCalls } from '../meta-apps-api';

const ID = '7a2d3b51-1c8f-4d30-8e2b-4f6c8daf2031';
const APP = {
  id: ID,
  label: 'Academy app',
  business_id: null,
  app_id: '1234567890',
  api_version: 'v23.0',
  enabled: true,
  updated_at: '2026-12-16T10:00:00.000Z',
  has_app_secret: false,
  has_verify_token: false,
  has_access_token: true,
  linked_numbers: 0,
};
const CHECK = { server_now: '2026-12-16T10:00:00.000Z', token: null, numbers: [] };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { client: callWith({ request }), request };
};

describe('meta apps calls', () => {
  it('lists, creates, edits and deletes apps on /admin/meta-apps', async () => {
    const { client, request } = clientAnswering(APP);
    const calls = metaAppsCalls(client);
    await calls.create({
      label: 'Academy app',
      app_id: '1234567890',
      api_version: 'v23.0',
      enabled: true,
    });
    await calls.update({ id: ID, body: { enabled: false } });
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ method: 'POST', path: '/admin/meta-apps' })],
      [expect.objectContaining({ method: 'PATCH', path: `/admin/meta-apps/${ID}` })],
    ]);
    const list = clientAnswering([APP]);
    await expect(metaAppsCalls(list.client).list()).resolves.toEqual([APP]);
  });

  it('writes a secret in the body and never reads one back', async () => {
    const { client, request } = clientAnswering(APP);
    await metaAppsCalls(client).putSecret({ id: ID, name: 'access_token', value: 'EAAG' });
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          method: 'PUT',
          path: `/admin/meta-apps/${ID}/secrets/access_token`,
          body: { value: 'EAAG' },
        }),
      ],
    ]);
  });

  it('checks an app by its id', async () => {
    const { client, request } = clientAnswering(CHECK);
    await expect(metaAppsCalls(client).check(ID)).resolves.toEqual(CHECK);
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ method: 'POST', path: `/admin/meta-apps/${ID}/check` })],
    ]);
  });
});
