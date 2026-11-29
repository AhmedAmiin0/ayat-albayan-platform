import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { DriveBackupStatus } from './DriveBackupStatus';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const granted = vi.hoisted(() => new Set<string>(['settings.write']));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: (p: string) => granted.has(p) }),
}));

const b = t.integrations.driveBackup;
const GB = 1024 ** 3;
const answer = {
  enabled: true,
  ready: { minio: true, google: true },
  last: {
    label: '2026-11-07',
    finished_at: '2026-11-07T01:10:00Z',
    objects: 3,
    skipped: 0,
    bytes_raw: 2 * GB,
    bytes_compressed: GB,
  },
  last_error: null,
  quota: { limit: 15 * GB, free: GB, usage: 14 * GB, at: '2026-11-07T01:00:00Z' },
  low_quota: true,
  skipped: { count: 0, items: [] },
  waiting: 0,
  last_run_at: '2026-11-07T01:00:00Z',
};

afterEach(() => {
  mockApi.reset('read');
  granted.clear();
  granted.add('settings.write');
});

describe('<DriveBackupStatus> under «التخزين»', () => {
  it('reads GET /settings/integrations/storage-backup and warns under 2 GB free', async () => {
    mockApi.onRead(() => ({ data: answer }));
    renderWithClient(<DriveBackupStatus />);
    expect((await screen.findByRole('alert')).textContent).toContain(b.lowQuota);
    expect(screen.getByText(b.note)).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/settings/integrations/storage-backup',
    });
  });

  it('objects waiting for room, and the skipped ones by name', async () => {
    const items = [{ id: 'reports/bad.pdf', size: 1024, reason: 'read_failed' }];
    mockApi.onRead(() => ({
      data: { ...answer, low_quota: false, waiting: 2, skipped: { count: 1, items } },
    }));
    renderWithClient(<DriveBackupStatus />);
    expect((await screen.findByRole('alert')).textContent).toContain(b.waiting.two);
    expect(screen.getByText(/reports\/bad\.pdf/).textContent).toContain(b.skipReasons.read_failed);
  });

  it('a big object Drive refused is named as an upload failure, not a MinIO one', async () => {
    const items = [{ id: 'recordings/r.mp4', size: 2 * GB, reason: 'upload_failed' }];
    const data = { ...answer, low_quota: false, skipped: { count: 1, items } };
    mockApi.onRead(() => ({ data }));
    renderWithClient(<DriveBackupStatus />);
    const line = await screen.findByText(/recordings\/r\.mp4/);
    expect(line.textContent).toContain(b.skipReasons.upload_failed);
  });

  it('a failed read says so', async () => {
    mockApi.onRead(() => Promise.reject(new Error('network')));
    renderWithClient(<DriveBackupStatus />);
    expect((await screen.findByRole('alert')).textContent).toContain(b.loadError);
  });

  it('a user the API would refuse: no row, no request, no false load error', () => {
    granted.clear();
    mockApi.onRead(() => Promise.reject(new Error('403')));
    renderWithClient(<DriveBackupStatus />);
    expect(screen.queryByRole('region', { name: b.title })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(mockApi.reads()).toHaveLength(0);
  });
});
