import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { NUMBERS_QUERY_KEYS } from '@/lib/settings/query-keys';
import { fetchCount } from '@/features/messaging/numbers/numbers-test-kit';
import {
  findAppCard,
  renderAppsTab,
} from '@/features/messaging/numbers/meta-apps/testing/meta-apps-test-kit';
import { metaAppView } from '@/features/messaging/numbers/meta-apps/testing/meta-apps.fixture';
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

async function openAdd() {
  const { client } = renderAppsTab(apiFetch);
  await findAppCard('Academy app');
  fireEvent.click(screen.getByRole('button', { name: m.actions.add }));
  return { client, dialog: screen.getByRole('dialog', { name: m.form.addTitle }) };
}
const type = (dialog: HTMLElement, label: string, value: string) =>
  fireEvent.change(within(dialog).getByLabelText(label, { exact: false }), { target: { value } });
const save = (dialog: HTMLElement) =>
  fireEvent.click(within(dialog).getByRole('button', { name: m.actions.save }));

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('«إضافة إعدادات فيسبوك»', () => {
  it('a bad version or id is said under its field and nothing is sent', async () => {
    const { dialog } = await openAdd();
    type(dialog, m.fields.label, 'Second app');
    type(dialog, m.fields.app_id, 'not an id!');
    type(dialog, m.fields.api_version, 'v23');
    save(dialog);
    expect(await within(dialog).findByText(m.errors.invalid_version)).toBeTruthy();
    expect(within(dialog).getByText(m.errors.invalid_id)).toBeTruthy();
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('a valid app is POSTed enabled (no business id: null), then the lists refetch', async () => {
    const { client, dialog } = await openAdd();
    type(dialog, m.fields.label, ' Second app ');
    type(dialog, m.fields.app_id, '3234567890');
    type(dialog, m.fields.api_version, 'v23.0');
    apiSend.mockResolvedValue(metaAppView());
    save(dialog);
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', '/admin/meta-apps', {
        label: 'Second app',
        business_id: null,
        app_id: '3234567890',
        api_version: 'v23.0',
        enabled: true,
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fetchCount(apiFetch, '/admin/meta-apps')).toBe(2);
    expect(client.getQueryState(NUMBERS_QUERY_KEYS.numbers)?.isInvalidated).toBe(true);
  });
});
