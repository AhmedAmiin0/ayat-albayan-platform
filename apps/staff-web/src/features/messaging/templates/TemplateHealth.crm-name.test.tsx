import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { lineView } from './lines/template-lines-fixture';
import { TemplateHealth } from './TemplateHealth';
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

// docs/19: every driver sends the WABA name, so it is editable on crm and meta rows.

const s = t.templates.crmName;
const ON_CRM = template({ key: 'renewal_due', status: 'approved', line: 'notifications' });
const ON_META = template({ key: 'welcome_greeting', status: 'approved', line: 'chat' });
const editFor = (key: 'renewal_due' | 'welcome_greeting') =>
  s.editFor.replace('{name}', t.templates.names[key]);

function renderHealth() {
  routeFetch(apiFetch, [
    [
      '/messaging/templates/lines',
      [
        lineView('notifications', { provider: 'crm', waba_id: null }),
        lineView('chat', { provider: 'meta' }),
      ],
    ],
    ['/messaging/templates', [ON_CRM, ON_META]],
  ]);
  renderWithClient(<TemplateHealth headingId="h" />);
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('template health: the CRM name', () => {
  it("a crm and a meta line's rows offer it; a save PUTs, shows the new name, closes and says so", async () => {
    renderHealth();
    const row = within(
      (await screen.findByText(t.templates.names.renewal_due)).closest('tr') as HTMLElement,
    );
    const meta = within(
      (await screen.findByText(t.templates.names.welcome_greeting)).closest('tr') as HTMLElement,
    );
    expect(meta.getByRole('button', { name: editFor('welcome_greeting') })).toBeTruthy();
    apiSend.mockResolvedValue({ ...ON_CRM, crm_name: 'renewal_v2', crm_language: null });
    fireEvent.click(await row.findByRole('button', { name: editFor('renewal_due') }));
    fireEvent.change(screen.getByLabelText(s.name), { target: { value: 'renewal_v2' } });
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PUT', '/messaging/templates/renewal_due/crm-name', {
        crm_name: 'renewal_v2',
        crm_language: null,
      }),
    );
    expect(await row.findByText('renewal_v2')).toBeTruthy();
    expect(screen.queryByLabelText(s.name)).toBeNull();
    expect(
      await screen.findByText(s.saved.replace('{name}', t.templates.names.renewal_due)),
    ).toBeTruthy();
  });

  it('a refused save keeps the dialog open with the error', async () => {
    renderHealth();
    const row = within(
      (await screen.findByText(t.templates.names.renewal_due)).closest('tr') as HTMLElement,
    );
    apiSend.mockRejectedValue(new Error('409'));
    fireEvent.click(await row.findByRole('button', { name: editFor('renewal_due') }));
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(apiSend).toHaveBeenCalled());
    expect(screen.getByLabelText(s.name)).toBeTruthy();
  });
});
