import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../core/http';
import { backupCalls } from '../backup-api';

const view = {
  enabled: true,
  ready: { minio: true, google: true },
  last: null,
  last_run_at: '2026-11-26T23:00:00+00:00',
  last_error: null,
  quota: null,
  low_quota: false,
  skipped: { count: 0, items: [] },
  waiting: 2,
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('drive backup calls', () => {
  it('reads the status line on the path of today', async () => {
    const { client, request } = clientAnswering({ data: view });
    await expect(backupCalls(client).status()).resolves.toEqual({ data: view });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/settings/integrations/storage-backup' }),
    );
  });

  it('refuses an answer outside the shared view', async () => {
    const { client } = clientAnswering({ data: { ...view, waiting: -1 } });
    await expect(backupCalls(client).status()).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
  });
});
