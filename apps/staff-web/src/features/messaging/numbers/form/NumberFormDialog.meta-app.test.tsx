import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { numberView } from '@/features/messaging/numbers/numbers.fixture';
import { fetchCount, renderPanel } from '@/features/messaging/numbers/numbers-test-kit';
import { APP_ID } from '@/features/messaging/numbers/meta-apps/testing/meta-apps.fixture';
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

const n = t.numbers;
const p = t.metaApps.picker;

const picker = (dialog: HTMLElement) => within(dialog).getByLabelText<HTMLSelectElement>(p.label);
const save = (dialog: HTMLElement) =>
  fireEvent.click(within(dialog).getByRole('button', { name: n.actions.save }));

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('«إعدادات فيسبوك» picker on the number form', () => {
  it('lists the saved apps after «بدون»; a picked app is sent as meta_app_id', async () => {
    renderPanel(apiFetch);
    await screen.findByRole('article', { name: 'Notifications line' });
    fireEvent.click(screen.getByRole('button', { name: n.actions.add }));
    const dialog = screen.getByRole('dialog', { name: n.form.addTitle });
    await within(dialog).findByRole('option', { name: 'Academy app' });
    expect(picker(dialog).value).toBe('');
    expect(within(dialog).getAllByRole('option', { name: p.none })).toHaveLength(1);
    fireEvent.change(within(dialog).getByLabelText(n.fields.label, { exact: false }), {
      target: { value: 'Backup' },
    });
    fireEvent.change(within(dialog).getByLabelText(n.fields.phone_number_id, { exact: false }), {
      target: { value: '1000000005' },
    });
    fireEvent.change(picker(dialog), { target: { value: APP_ID } });
    apiSend.mockResolvedValue(numberView());
    save(dialog);
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith(
        'POST',
        '/admin/numbers',
        expect.objectContaining({ meta_app_id: APP_ID }),
      ),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fetchCount(apiFetch, '/admin/meta-apps')).toBe(2);
  });

  it('a linked number starts on its app; «بدون» sends meta_app_id null', async () => {
    renderPanel(apiFetch, { numbers: [numberView({ meta_app_id: APP_ID })] });
    const card = await screen.findByRole('article', { name: 'Notifications line' });
    fireEvent.click(within(card).getByRole('button', { name: n.actions.edit }));
    const dialog = screen.getByRole('dialog', { name: n.form.editTitle });
    await within(dialog).findByRole('option', { name: 'Academy app' });
    expect(picker(dialog).value).toBe(APP_ID);
    fireEvent.change(picker(dialog), { target: { value: '' } });
    apiSend.mockResolvedValue(numberView());
    save(dialog);
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PATCH', '/admin/numbers/num-1', { meta_app_id: null }),
    );
  });

  it.each(['evolution', 'kapso', 'crm'])('a %s number has no picker', async (provider) => {
    renderPanel(apiFetch);
    await screen.findByRole('article', { name: 'Notifications line' });
    fireEvent.click(screen.getByRole('button', { name: n.actions.add }));
    const dialog = screen.getByRole('dialog', { name: n.form.addTitle });
    expect(picker(dialog)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText(n.fields.provider), {
      target: { value: provider },
    });
    expect(within(dialog).queryByLabelText(p.label)).toBeNull();
  });
});
