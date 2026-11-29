import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../core/http/testing/answering-call';
import { googleAdminCalls } from '../google-admin-api';

const ITEM_ID = '0b9f4a52-3c1e-4d7a-9a7e-2f1c3b4d5e6f';

describe('google sync admin calls', () => {
  it('reads the status, the consent url and the log on the paths of today', async () => {
    const api = answeringCall({ url: 'https://accounts.google.com' });
    const calls = googleAdminCalls(api.call);
    await expect(calls.connect()).resolves.toEqual({ url: 'https://accounts.google.com' });
    await expect(calls.status()).rejects.toMatchObject({ body: { code: 'bad_response' } });
    await expect(calls.items()).rejects.toMatchObject({ body: { code: 'bad_response' } });
    const paths = api.reads().map((sent) => sent.path);
    expect(paths).toEqual(['/admin/google/connect', '/admin/google/status', '/admin/google/items']);
  });

  it('sends the changes with their bodies', async () => {
    const api = answeringCall({ queued: 2 });
    const calls = googleAdminCalls(api.call);
    const drive = { root_folder_id: '1AbCdEfGhIjKlMnOpQrStUv', summary_sheet_id: null };
    await Promise.allSettled([
      calls.disconnect(),
      calls.settings({ enabled: true }),
      calls.discover(),
      calls.drive(drive),
      calls.retry({ id: ITEM_ID }),
    ]);
    await expect(calls.reconcile()).resolves.toEqual({ queued: 2 });
    expect(api.writes().map(({ method, path, body }) => [method, path, body])).toEqual([
      ['POST', '/admin/google/disconnect', undefined],
      ['PUT', '/admin/google/settings', { enabled: true }],
      ['POST', '/admin/google/discover', undefined],
      ['PUT', '/admin/google/drive', drive],
      ['POST', `/admin/google/items/${ITEM_ID}/retry`, undefined],
      ['POST', '/admin/google/reconcile', undefined],
    ]);
  });
});
