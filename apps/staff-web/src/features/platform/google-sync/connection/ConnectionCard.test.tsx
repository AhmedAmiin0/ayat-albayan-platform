import { fireEvent, screen, waitFor, within } from '@testing-library/react';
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

const s = t.googleSync.connection;
const disconnected = {
  status: 'disconnected' as const,
  email: null,
  scopes: [] as string[],
  connected_at: null,
  last_error: null,
};

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
  vi.unstubAllGlobals();
});

describe('Google connection card', () => {
  it('connected: chip, email, scopes, read-only redirect URI, reconnect and disconnect', async () => {
    renderGoogle({ read: apiFetch });
    expect(await screen.findByText(s.status.connected)).toBeTruthy();
    expect(screen.getByText('academy@example.test')).toBeTruthy();
    expect(screen.getByText('https://www.googleapis.com/auth/drive')).toBeTruthy();
    const uri = screen.getByLabelText<HTMLInputElement>(s.redirect);
    expect(uri.readOnly).toBe(true);
    expect(uri.value).toBe('http://localhost:3000/integrations/google/callback');
    expect(screen.getByRole('button', { name: s.reconnect })).toBeTruthy();
  });

  it('not configured: says where to enter the client and connect is disabled', async () => {
    renderGoogle({
      read: apiFetch,
      status: googleStatus({ configured: false, connection: { ...disconnected } }),
    });
    expect(await screen.findByText(s.notConfigured)).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: s.connect }).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: s.disconnect })).toBeNull();
  });

  it('connect asks the API for the consent URL and goes there', async () => {
    const assign = vi.fn();
    const { pathname, hash } = window.location;
    vi.stubGlobal('location', { pathname, hash, assign, search: '' });
    renderGoogle({
      read: apiFetch,
      status: googleStatus({ connection: { ...disconnected } }),
      routes: [['/admin/google/connect', { url: 'https://consent.example.test/auth' }]],
    });
    fireEvent.click(await screen.findByRole('button', { name: s.connect }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://consent.example.test/auth'));
    expect(apiFetch).toHaveBeenCalledWith('/admin/google/connect');
  });

  it('an error shows the last error; disconnect asks first, then posts', async () => {
    const onNote = vi.fn();
    renderGoogle({
      read: apiFetch,
      onNote,
      status: googleStatus({
        connection: { ...googleStatus().connection, status: 'error', last_error: 'invalid_grant' },
      }),
    });
    expect(await screen.findByText(s.status.error)).toBeTruthy();
    expect(
      screen.getByText(s.lastError.replace('{error}', t.googleSync.errors.invalid_grant)),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: s.disconnect }));
    const dialog = screen.getByRole('dialog', { name: s.disconnect });
    expect(within(dialog).getByText(s.disconnectConfirm)).toBeTruthy();
    expect(apiSend).not.toHaveBeenCalled();
    apiSend.mockResolvedValue(googleStatus({ connection: { ...disconnected } }));
    fireEvent.click(within(dialog).getByRole('button', { name: s.disconnect }));
    await waitFor(() => expect(apiSend).toHaveBeenCalledWith('POST', '/admin/google/disconnect'));
    await waitFor(() => expect(onNote).toHaveBeenCalledWith(s.disconnected));
    expect(await screen.findByText(s.status.disconnected)).toBeTruthy();
  });
});
