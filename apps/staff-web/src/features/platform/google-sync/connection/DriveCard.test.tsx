import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { googleStatus } from '@/features/platform/google-sync/google.fixture';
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

const s = t.googleSync.drive;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('Drive card', () => {
  it('shows what the search found and confirms the folder and the sheet by id', async () => {
    const onNote = vi.fn();
    renderGoogle({ read: apiFetch, onNote });
    expect(await screen.findByText('Root Reports Folder')).toBeTruthy();
    expect(screen.getByText('Summary Sheet')).toBeTruthy();
    const confirmed = googleStatus({
      drive: {
        root_folder_id: 'fake-root-folder-0001',
        root_folder_name: 'Root Reports Folder',
        summary_sheet_id: 'fake-summary-sheet-01',
        confirmed_at: '2026-10-22T09:00:00Z',
      },
    });
    apiSend.mockResolvedValue(confirmed);
    fireEvent.click(screen.getByRole('button', { name: s.confirm }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PUT', '/admin/google/drive', {
        root_folder_id: 'fake-root-folder-0001',
        summary_sheet_id: 'fake-summary-sheet-01',
      }),
    );
    await waitFor(() => expect(onNote).toHaveBeenCalledWith(s.saved));
    expect(await screen.findByText(t.googleSync.common.confirmed)).toBeTruthy();
    expect(screen.queryByRole('button', { name: s.confirm })).toBeNull();
  });

  it('never searched: says so; the search posts discover', async () => {
    renderGoogle({ read: apiFetch, status: googleStatus({ discovery: null }) });
    expect(await screen.findByText(s.never)).toBeTruthy();
    apiSend.mockResolvedValue(googleStatus());
    fireEvent.click(screen.getByRole('button', { name: s.discover }));
    await waitFor(() => expect(apiSend).toHaveBeenCalledWith('POST', '/admin/google/discover'));
    expect(await screen.findByText('Root Reports Folder')).toBeTruthy();
  });

  it('the search needs a connected account', async () => {
    const connection = {
      status: 'disconnected' as const,
      email: null,
      scopes: [] as string[],
      connected_at: null,
      last_error: null,
    };
    renderGoogle({ read: apiFetch, status: googleStatus({ connection, discovery: null }) });
    expect(
      (await screen.findByRole<HTMLButtonElement>('button', { name: s.discover })).disabled,
    ).toBe(true);
  });
});
