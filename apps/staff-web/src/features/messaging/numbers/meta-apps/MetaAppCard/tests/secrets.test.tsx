import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  findAppCard,
  renderAppsTab,
} from '@/features/messaging/numbers/meta-apps/testing/meta-apps-test-kit';
import {
  APP_ID,
  metaAppView,
} from '@/features/messaging/numbers/meta-apps/testing/meta-apps.fixture';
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
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

const m = t.metaApps;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

const secretField = (card: HTMLElement, name: 'verify_token' | 'access_token') =>
  within(
    within(card).getByRole('group', { name: m.secrets[name] }),
  ).getByPlaceholderText<HTMLInputElement>(m.secrets.placeholder);

describe('an app’s secrets (write-only)', () => {
  it('never prefilled; save PUTs the trimmed value and empties the field', async () => {
    renderAppsTab(apiFetch);
    const card = await findAppCard('Academy app');
    const field = secretField(card, 'verify_token');
    expect(field.type).toBe('password');
    expect(field.value).toBe('');
    fireEvent.change(field, { target: { value: ' fake-verify ' } });
    apiSend.mockResolvedValue(metaAppView({ has_verify_token: true }));
    const row = within(card).getByRole('group', { name: m.secrets.verify_token });
    fireEvent.click(within(row).getByRole('button', { name: m.secrets.save }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith(
        'PUT',
        `/admin/meta-apps/${APP_ID}/secrets/verify_token`,
        { value: 'fake-verify' },
      ),
    );
    await waitFor(() => expect(secretField(card, 'verify_token').value).toBe(''));
  });

  it('clearing a saved secret asks first, then DELETEs it', async () => {
    renderAppsTab(apiFetch);
    const card = await findAppCard('Academy app');
    const row = within(card).getByRole('group', { name: m.secrets.access_token });
    expect(within(card).getAllByRole('button', { name: m.secrets.clear })).toHaveLength(2);
    fireEvent.click(within(row).getByRole('button', { name: m.secrets.clear }));
    const dialog = screen.getByRole('dialog', {
      name: `${m.secrets.clear}: ${m.secrets.access_token}`,
    });
    expect(apiSend).not.toHaveBeenCalled();
    apiSend.mockResolvedValue(metaAppView({ has_access_token: false }));
    fireEvent.click(within(dialog).getByRole('button', { name: m.secrets.clear }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith(
        'DELETE',
        `/admin/meta-apps/${APP_ID}/secrets/access_token`,
      ),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
