import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ChatActionsProvider } from '@/features/messaging/inbox/shared/ChatActionsProvider';
import { message, PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { MessageLog } from '@/features/messaging/inbox/messages/components/MessageLog';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { bySend, mockCall } from '@ab/testing/mock-call';

const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const base = {
  phone: PHONE,
  hasMore: false,
  loadingOlder: false,
  onOlder: vi.fn(),
  waitingKeys: new Set<string>(),
};
const held = message({
  id: 'c3333333-3333-4333-8333-333333333333',
  lead_id: null,
  direction: 'outbound',
  status: 'failed',
  error_code: 'reopen_failed',
  body: 'السلام عليكم',
  phone_e164: PHONE,
});

it('the menu item calls app-send, then opens WhatsApp Web', async () => {
  const tab = { opener: {}, location: { replace: vi.fn() }, close: vi.fn() };
  const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
  vi.mocked(apiSend).mockResolvedValue({ ...held, app_send_until: '2026-11-06T12:10:00Z' });
  renderWithClient(
    <ChatActionsProvider thread={thread()} enabled>
      <MessageLog {...base} messages={[held]} />
    </ChatActionsProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: t.inbox.reply.menu }));
  const menu = screen.getByRole('button', { name: t.inbox.copy.label }).parentElement;
  fireEvent.click(
    within(menu as HTMLElement).getByRole('button', { name: t.messages.whatsappSend.action }),
  );
  await waitFor(() => expect(tab.location.replace).toHaveBeenCalled());
  expect(apiSend).toHaveBeenCalledWith('POST', `/messages/${held.id}/app-send`);
  expect(String(tab.location.replace.mock.calls[0]?.[0])).toMatch(
    /^https:\/\/web\.whatsapp\.com\/send\?phone=/,
  );
  open.mockRestore();
});
