import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { googleKeys } from '@/features/platform/keys';
import { googleStatus, googleTeachers } from './google.fixture';
import { renderGoogle } from '@/features/platform/google-sync/testing/google-test-utils';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

// What a mapping or a search changes on another tab is marked stale, so that tab fetches it again.
const calls = (prefix: string) =>
  apiFetch.mock.calls.filter(([p]) => String(p).startsWith(prefix)).length;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('Google section refreshes', () => {
  it('a confirmed teacher calendar refreshes the status (the live confirmation lists it) and the log', async () => {
    const client = renderGoogle({ read: apiFetch, tab: 'teachers' });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const row = (await screen.findByText('Teacher A')).closest('li') as HTMLElement;
    const status = calls('/admin/google/status');
    apiSend.mockResolvedValue(googleTeachers());
    fireEvent.click(within(row).getByRole('button', { name: t.googleSync.common.confirm }));
    await waitFor(() => expect(calls('/admin/google/status')).toBeGreaterThan(status));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: googleKeys.items() });
  });

  it('«ابحث في Google» refreshes the student suggestions too', async () => {
    const client = renderGoogle({ read: apiFetch });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    apiSend.mockResolvedValue(googleStatus());
    fireEvent.click(await screen.findByRole('button', { name: t.googleSync.drive.discover }));
    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: googleKeys.students() }),
    );
  });

  it('turning sync on while the mode is live asks with the confirmation that names the targets', async () => {
    renderGoogle({
      read: apiFetch,
      status: googleStatus({ settings: { enabled: false, mode: 'live', window_days: 60 } }),
    });
    fireEvent.click(await screen.findByRole('button', { name: t.googleSync.confirm.enableOk }));
    const dialog = screen.getByRole('dialog', { name: t.googleSync.confirm.liveTitle });
    expect(within(dialog).getByText(/Calendar Teacher A/)).toBeTruthy();
    apiSend.mockResolvedValue(googleStatus());
    fireEvent.click(within(dialog).getByRole('button', { name: t.googleSync.confirm.ok }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PUT', '/admin/google/settings', { enabled: true }),
    );
  });
});
