import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { googleStatus } from '@/features/platform/google-sync/google.fixture';
import { GoogleSection } from '@/features/platform/google-sync/GoogleSection';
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

const s = t.googleSync;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
  window.history.replaceState(null, '', '/');
});

describe('Google section: states', () => {
  it("shows a skeleton while the status loads, then the connection tab's cards", async () => {
    renderGoogle({ read: apiFetch });
    expect(screen.getByTestId('google-skeleton').getAttribute('aria-busy')).toBe('true');
    expect(await screen.findByRole('heading', { name: s.connection.title })).toBeTruthy();
    for (const title of [s.switches.title, s.drive.title]) {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeTruthy();
    }
    for (const title of [s.teachers.title, s.students.title, s.log.title]) {
      expect(screen.queryByRole('heading', { name: title })).toBeNull();
    }
    expect(screen.getByText(s.intro)).toBeTruthy();
    // The page's h1 names the module; each card is an h2 under it, with no repeated title.
    expect(screen.queryByRole('heading', { name: s.title })).toBeNull();
    expect(screen.queryAllByRole('heading', { level: 4 })).toHaveLength(0);
    // No role=status at rest: the settings page owns the one status region.
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('a failed status load says so and «إعادة المحاولة» asks again', async () => {
    apiFetch.mockRejectedValueOnce(new Error('down'));
    renderWithClient(<GoogleSection tab="log" onTab={vi.fn()} onNote={vi.fn()} />);
    expect(await screen.findByText(s.loadError)).toBeTruthy();
    routeFetch(apiFetch, [
      ['/admin/google/status', googleStatus()],
      ['/admin/google/items', []],
    ]);
    fireEvent.click(screen.getByRole('button', { name: s.retry }));
    expect(await screen.findByText(s.log.empty)).toBeTruthy();
  });
});

describe('OAuth return (?google=…)', () => {
  it('connected: an info toast, and the query leaves the URL (same page)', async () => {
    window.history.replaceState(null, '', '/admin/settings/google?google=connected');
    renderGoogle({ read: apiFetch });
    expect((await screen.findByRole('status')).textContent).toContain(s.connection.connected);
    await waitFor(() => expect(window.location.search).toBe(''));
    expect(window.location.pathname).toBe('/admin/settings/google');
    expect(window.location.hash).toBe('');
  });

  it('error: an error toast naming the reason', async () => {
    window.history.replaceState(null, '', '/admin/settings/google?google=error&reason=denied');
    renderGoogle({ read: apiFetch });
    expect((await screen.findByRole('status')).textContent).toContain(
      s.connection.failed.replace('{reason}', s.connection.reasons.denied),
    );
    await waitFor(() => expect(window.location.search).toBe(''));
  });
});
