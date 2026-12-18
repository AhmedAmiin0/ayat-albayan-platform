import { fireEvent, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { t } from '@ab/web-kit';
import type { MessageView } from '@ab/shared';
import { ChatActionsProvider } from '@/features/messaging/inbox/shared/ChatActionsProvider';
import { MessageLog } from '@/features/messaging/inbox/messages/components/MessageLog';
import { SelectionBar } from '@/features/messaging/inbox/messages/components/select';
import { message, PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';

export const FIRST = message({
  id: '0b6f4a52-1c3e-4f7a-8b9d-1e2f3a4b5c61',
  body: 'Can we move the time?',
  created_at: '2026-12-18T07:52:00Z',
  forwardable: true,
  replyable: true,
});
export const SECOND = message({
  id: '0b6f4a52-1c3e-4f7a-8b9d-1e2f3a4b5c62',
  body: 'Yes, God willing',
  direction: 'outbound',
  status: 'sent',
  sender_name: 'Zahra',
  created_at: '2026-12-18T07:55:00Z',
  forwardable: true,
  replyable: true,
});

const base = {
  phone: PHONE,
  hasMore: false,
  loadingOlder: false,
  onOlder: vi.fn(),
  waitingKeys: new Set<string>(),
};

/** The chat's log with the bar where the reply box sits, as ThreadPane mounts them. */
export function renderChat(messages: MessageView[] = [FIRST, SECOND]) {
  return renderWithClient(
    <ChatActionsProvider thread={thread({ display_name: 'Umm Yusuf' })} enabled>
      <MessageLog {...base} messages={messages} />
      <SelectionBar />
    </ChatActionsProvider>,
  );
}

/** Select several, from the first bubble's menu. */
export function startSelecting() {
  fireEvent.click(screen.getAllByRole('button', { name: t.inbox.reply.menu })[0] as HTMLElement);
  fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.select.many }));
}

export const bar = () => within(screen.getByRole('toolbar', { name: t.inbox.multi.bar }));

const MARK = new RegExp(`^${t.inbox.select.check}: `);

export const marks = () => screen.getAllByRole('button', { name: MARK });
