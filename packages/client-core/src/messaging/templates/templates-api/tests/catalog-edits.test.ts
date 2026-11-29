import { describe, expect, it } from 'vitest';
import { parsedCall } from '../../../../core/http/testing/answering-call';
import { adminTemplateCalls } from '../../admin-templates-api';
import { view } from './templates.test-util';

const clientOf = () => {
  const api = parsedCall();
  api.onRead(() => [view]);
  api.onWrite(() => view);
  return api;
};

describe('template catalog', () => {
  const line = {
    line: 'chat',
    configured: true,
    provider: 'meta',
    waba_id: '1',
    phone_number_id: '2',
    last_checked_at: null,
    last_sync: null,
  };

  it("creates on the registry and reads each line's facts", async () => {
    const client = clientOf();
    const admin = adminTemplateCalls(client.call);
    const body = { key: 'offer_x', line: 'chat', category: 'utility', body: 'نص' } as const;
    await expect(admin.create(body)).resolves.toEqual(view);
    expect(client.writes()).toEqual([{ method: 'POST', path: '/messaging/templates', body }]);
    client.onRead(() => [line]);
    await expect(admin.lines()).resolves.toEqual([line]);
    expect(client.reads().at(-1)).toEqual({ method: 'GET', path: '/messaging/templates/lines' });
  });

  it('checks one line or every line', async () => {
    const client = clientOf();
    client.onWrite(() => ({ lines: [], templates: [view] }));
    const admin = adminTemplateCalls(client.call);
    await expect(admin.health({ line: 'chat' })).resolves.toEqual({ lines: [], templates: [view] });
    const path = '/messaging/templates/health';
    expect(client.writes()).toContainEqual({ method: 'POST', path, body: { line: 'chat' } });
    await admin.health({});
    expect(client.writes().at(-1)).toEqual({ method: 'POST', path, body: {} });
  });
});

describe('template edits', () => {
  const at = (end: string) => `/messaging/templates/a%20b/${end}`;

  it('submits, moves and sets the number of one template', async () => {
    const client = clientOf();
    const admin = adminTemplateCalls(client.call);
    await expect(admin.submit('a b')).resolves.toEqual(view);
    expect(client.writes().at(-1)).toEqual({ method: 'POST', path: at('submit') });
    client.onWrite(() => ({ template: view, sync: null }));
    await expect(admin.moveLine({ key: 'a b', line: 'chat' })).resolves.toEqual({
      template: view,
      sync: null,
    });
    const last = () => client.writes().at(-1);
    expect(last()).toEqual({ method: 'PATCH', path: at('line'), body: { line: 'chat' } });
    client.onWrite(() => ({ template: view, not_approved_on_number: false }));
    await admin.setNumber({ key: 'a b', number_id: null });
    expect(last()).toEqual({ method: 'PUT', path: at('number'), body: { number_id: null } });
  });

  it('sets the crm status, the crm name and the allow-list', async () => {
    const client = clientOf();
    const admin = adminTemplateCalls(client.call);
    await admin.setCrmStatus({ key: 'a b', status: 'approved' });
    const last = () => client.writes().at(-1);
    expect(last()).toEqual({ method: 'PUT', path: at('crm-status'), body: { status: 'approved' } });
    const name = { crm_name: null, crm_language: null };
    await admin.setCrmName({ key: 'a b', ...name });
    expect(last()).toEqual({ method: 'PUT', path: at('crm-name'), body: name });
    await admin.setStarter({ key: 'a b', on: true });
    expect(last()).toEqual({ method: 'PATCH', path: at('starter'), body: { sales_starter: true } });
  });

  it('refuses a number answer without its warning', async () => {
    const client = clientOf();
    client.onWrite(() => ({ template: view }));
    await expect(
      adminTemplateCalls(client.call).setNumber({ key: 'k', number_id: null }),
    ).rejects.toThrow();
  });
});
