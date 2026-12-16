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

async function openEdit() {
  renderAppsTab(apiFetch);
  const card = await findAppCard('Academy app');
  fireEvent.click(within(card).getByRole('button', { name: m.actions.edit }));
  return screen.getByRole('dialog', { name: m.form.editTitle });
}
const field = (dialog: HTMLElement, label: string) =>
  within(dialog).getByLabelText<HTMLInputElement>(label, { exact: false });

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('«تعديل إعدادات فيسبوك»', () => {
  it('starts from the app and PATCHes its fields; an emptied business id is null', async () => {
    const dialog = await openEdit();
    expect(field(dialog, m.fields.label).value).toBe('Academy app');
    expect(field(dialog, m.fields.api_version).value).toBe('v23.0');
    fireEvent.change(field(dialog, m.fields.api_version), { target: { value: 'v24.0' } });
    fireEvent.change(field(dialog, m.fields.business_id), { target: { value: '' } });
    fireEvent.click(within(dialog).getByRole('checkbox', { name: m.fields.enabled }));
    apiSend.mockResolvedValue(metaAppView());
    fireEvent.click(within(dialog).getByRole('button', { name: m.actions.save }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PATCH', `/admin/meta-apps/${APP_ID}`, {
        label: 'Academy app',
        business_id: null,
        app_id: '1234567890',
        api_version: 'v24.0',
        enabled: false,
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('cancel closes without a call', async () => {
    const dialog = await openEdit();
    fireEvent.click(within(dialog).getByRole('button', { name: m.actions.cancel }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(apiSend).not.toHaveBeenCalled();
  });
});
