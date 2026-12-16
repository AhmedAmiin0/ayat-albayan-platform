import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { fetchCount } from '@/features/messaging/numbers/numbers-test-kit';
import {
  findAppCard,
  renderAppsTab,
} from '@/features/messaging/numbers/meta-apps/testing/meta-apps-test-kit';
import { SPARE_ID } from '@/features/messaging/numbers/meta-apps/testing/meta-apps.fixture';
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

async function askDelete() {
  renderAppsTab(apiFetch);
  const card = await findAppCard('Spare app');
  fireEvent.click(within(card).getByRole('button', { name: `${m.actions.delete}: Spare app` }));
  const dialog = screen.getByRole('dialog', { name: 'Spare app' });
  expect(within(dialog).getByText(m.actions.deleteConfirm)).toBeTruthy();
  return dialog;
}

describe('deleting an app', () => {
  it('asks first, then DELETEs and refetches the list', async () => {
    const dialog = await askDelete();
    apiSend.mockResolvedValue(undefined);
    fireEvent.click(within(dialog).getByRole('button', { name: m.actions.delete }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('DELETE', `/admin/meta-apps/${SPARE_ID}`),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fetchCount(apiFetch, '/admin/meta-apps')).toBe(2);
  });

  it('an app numbers still use cannot be deleted, and the button says why', async () => {
    renderAppsTab(apiFetch);
    const card = await findAppCard('Academy app');
    const button = within(card).getByRole('button', { name: `${m.actions.delete}: Academy app` });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    const hint = within(card).getByText(m.errors.meta_app_in_use);
    expect(button.getAttribute('aria-describedby')).toBe(hint.id);
    fireEvent.click(button);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('an app without numbers has no hint', async () => {
    renderAppsTab(apiFetch);
    const card = await findAppCard('Spare app');
    expect(within(card).queryByText(m.errors.meta_app_in_use)).toBeNull();
  });

  it('a failed delete says the delete failed, not a save', async () => {
    const dialog = await askDelete();
    apiSend.mockRejectedValue(new Error('down'));
    fireEvent.click(within(dialog).getByRole('button', { name: m.actions.delete }));
    expect(await within(dialog).findByText(m.errors.deleteFailed)).toBeTruthy();
  });

  it('a 409 meta_app_in_use (a number linked meanwhile) is said in words and the dialog stays', async () => {
    const dialog = await askDelete();
    apiSend.mockRejectedValue(
      new ApiError(409, { code: 'meta_app_in_use', message: 'meta_app_in_use' }),
    );
    fireEvent.click(within(dialog).getByRole('button', { name: m.actions.delete }));
    expect(await within(dialog).findByText(m.errors.meta_app_in_use)).toBeTruthy();
  });
});
