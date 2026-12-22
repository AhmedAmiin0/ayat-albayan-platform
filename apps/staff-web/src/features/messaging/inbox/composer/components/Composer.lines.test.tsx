import { currentServerNow } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SETTINGS } from '@/test/settings-fixture';
import { t } from '@ab/web-kit';
import { ComposerPhone } from './ComposerPhone';
import {
  ChatActionsContext,
  useChatActions,
} from '@/features/messaging/inbox/shared/chat-actions';
import { detail, message, PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane';
import { byPath, mockCall } from '@ab/testing/mock-call';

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

const replyFrom = t.inbox.line.replyFrom.replace('{line}', t.enums.waLine.notifications);
const fresh = new Date(currentServerNow().getTime() - 3_600_000).toISOString();
const NOTIFICATIONS = {
  last_inbound_line: 'notifications' as const,
  reply_line: 'notifications' as const,
  last_inbound_at: fresh,
  session_open: true,
};
const phoneProps = { context: {} as never, mode: 'text' as const, onMode: vi.fn(), teacher: false };

/** The composer while staff correct an earlier message. */
function Correcting() {
  const actions = useChatActions();
  return (
    <ChatActionsContext.Provider value={{ ...actions, editing: message({}) }}>
      <ComposerPhone thread={thread(NOTIFICATIONS)} {...phoneProps} gateNote={null} />
    </ChatActionsContext.Provider>
  );
}

afterEach(() => apiFetch.mockReset());

describe('the reply line in the composer (review W1, W8)', () => {
  it('W1 desktop: the note shows in text mode only; templates leave from the notifications line', async () => {
    routeFetch(apiFetch, [
      [`/threads/${encodeURIComponent(PHONE)}`, detail([message({ created_at: fresh })], NOTIFICATIONS)],
      ['/messaging/templates', []],
      ['/messages/gate', { open: true, reason: null, queued: 0 }],
      ['/settings', SETTINGS],
      ['/leads?', { items: [], total: 0, page: 1, pageSize: 5 }],
    ]);
    renderWithClient(<ThreadPane phone={PHONE} listSearch={{ page: 1 }} />);
    expect(await screen.findByText(replyFrom)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.inbox.composer.modeTemplate }));
    expect(
      screen
        .getByRole('button', { name: t.inbox.composer.modeTemplate })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.queryByText(replyFrom)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.inbox.composer.modeTemplate }));
    expect(screen.getByText(replyFrom)).toBeTruthy();
  });

  it('W1 phone: no reply line among the notices in template mode', () => {
    routeFetch(apiFetch, [['/messaging/templates', []]]);
    renderWithClient(
      <ComposerPhone
        thread={thread(NOTIFICATIONS)}
        {...phoneProps}
        gateNote={null}
        mode="template"
      />,
    );
    expect(screen.queryByText(replyFrom)).toBeNull();
  });

  it('phone: a chat answered from the chat line has no notice', () => {
    routeFetch(apiFetch, [['/messaging/templates', []]]);
    const usual = thread({ ...NOTIFICATIONS, reply_line: 'chat' });
    renderWithClient(<ComposerPhone thread={usual} {...phoneProps} gateNote={null} />);
    expect(screen.queryByTitle(t.inbox.noticeMore)).toBeNull();
  });

  it('phone: no reply line while correcting: it leaves from the number of its original', () => {
    routeFetch(apiFetch, [['/messaging/templates', []]]);
    renderWithClient(<Correcting />);
    expect(screen.queryByText(replyFrom)).toBeNull();
  });

  it('W8 phone: the reply line leads the notices; the window hint sits under the box', () => {
    routeFetch(apiFetch, [['/messaging/templates', []]]);
    renderWithClient(
      <ComposerPhone thread={thread(NOTIFICATIONS)} {...phoneProps} gateNote={null} />,
    );
    const notices = screen.getByRole('button', { name: new RegExp(replyFrom) });
    expect(notices.firstElementChild?.textContent).toBe(replyFrom);
    expect(notices.children).toHaveLength(1);
    const hint = screen.getByText(/^نافذة الرد مفتوحة: تبقّى 23 ساعة و0 دقيقة/);
    const box = screen.getByRole('textbox', { name: t.inbox.composer.messageLabel });
    expect(box.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
