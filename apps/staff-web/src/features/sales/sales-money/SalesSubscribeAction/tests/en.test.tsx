import { uid } from '@/features/messaging/inbox/testing/uid';
import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { detail, PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { byPath, mockCall } from '@ab/testing/mock-call';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({
  ...(await orig<object>()),
  locale: 'en',
}));
const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

describe('the sales money actions, English', () => {
  it('the buttons and the transfer step read in English', async () => {
    routeFetch(apiFetch, [
      [
        '/threads/%2B966501234567',
        detail([], { guardian_id: uid('g-1'), lead_id: null, lead_status: null }),
      ],
      ['/messaging/templates', []],
      ['/settings', {}],
      ['/sales/money/family', { students: [student({ open: [OPEN_SUB] })] }],
    ]);
    renderWithClient(
      <InboxModeContext.Provider value="sales">
        <ThreadPane phone={PHONE} listSearch={{ page: 1 }} />
      </InboxModeContext.Provider>,
    );
    expect(await screen.findByRole('button', { name: 'New subscription' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    fireEvent.click(screen.getByRole('button', { name: 'Record a bank transfer' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Record the bank transfer' }));
    expect(dialog.getByRole('button', { name: 'Pick the receipt from the chat' })).toBeTruthy();
    expect(dialog.getByRole('button', { name: 'Record the transfer' })).toBeTruthy();
    expect(dialog.getByText('Transfer date')).toBeTruthy();
  });
});
