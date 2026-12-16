import { currentServerNow } from '@ab/client-core';
import { z } from 'zod';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ChatActionsProvider } from '@/features/messaging/inbox/shared/ChatActionsProvider';
import { message, PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { MessageLog } from '@/features/messaging/inbox/messages/components/MessageLog';
import { emojiLabel } from './ReactionRow';
import { mockCall } from '@ab/testing/mock-call';

// The API is a mock: nothing reaches WhatsApp.
const mockApi = mockCall();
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
const now = currentServerNow().toISOString();
const ID = 'b1111111-1111-4111-8111-111111111111';
const TEXT = message({
  id: ID,
  lead_id: null,
  direction: 'inbound',
  body: 'السلام عليكم',
  replyable: true,
  created_at: now,
});
const PATH = `/threads/${encodeURIComponent(PHONE)}/messages/${ID}/reaction`;

function chat(m: typeof TEXT, reactable = true) {
  renderWithClient(
    <ChatActionsProvider thread={thread({ reactable, last_inbound_at: now })} enabled>
      <MessageLog {...base} messages={[m]} />
    </ChatActionsProvider>,
  );
}
const openMenu = () => fireEvent.click(screen.getByRole('button', { name: t.inbox.reply.menu }));

const emojiOf = (body: unknown) => z.object({ emoji: z.string() }).parse(body).emoji;

beforeEach(() => {
  mockApi.reset('write');
  mockApi.onWrite(async ({ body }) => ({
    message: { ...TEXT, reactions: { theirs: null, ours: emojiOf(body), ours_by: 'هبة' } },
    status: 'sent',
    error_code: null,
    error_text: null,
  }));
});

describe('the bubble menu’s emoji row', () => {
  it('shows the six emoji first, with spoken names; a click reacts once and closes the menu', async () => {
    chat(TEXT);
    openMenu();
    const row = within(screen.getByRole('group', { name: t.inbox.reactions.bar }));
    expect(row.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(
      ['👍', '❤️', '😂', '😮', '😢', '🙏'].map(emojiLabel),
    );
    fireEvent.click(row.getByRole('button', { name: emojiLabel('❤️') }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(mockApi.writes()).toContainEqual({
      method: 'PUT',
      path: PATH,
      body: { emoji: '❤️', clientRequestId: expect.any(String) },
    });
    expect(screen.queryByRole('group', { name: t.inbox.reactions.bar })).toBeNull();
  });

  it('our current emoji is pressed, and a click on it removes it', async () => {
    chat({ ...TEXT, reactions: { theirs: null, ours: '👍', ours_by: 'هبة' } });
    openMenu();
    const ours = screen.getByRole('button', { name: emojiLabel('👍') });
    expect(ours.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(ours);
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'PUT',
        path: PATH,
        body: { emoji: null, clientRequestId: expect.any(String) },
      }),
    );
  });

  it('no row on a line that cannot react (the CRM line)', () => {
    chat(TEXT, false);
    openMenu();
    expect(screen.queryByRole('group', { name: t.inbox.reactions.bar })).toBeNull();
  });

  it('a refused reaction says so', async () => {
    mockApi.onWrite(() => Promise.reject(new Error('offline')));
    chat(TEXT);
    openMenu();
    fireEvent.click(screen.getByRole('button', { name: emojiLabel('😂') }));
    expect(await screen.findByText(t.inbox.reactions.failed)).toBeTruthy();
  });
});

describe('the pill', () => {
  it('shows theirs and ours and names who reacted', () => {
    chat({ ...TEXT, reactions: { theirs: '❤️', ours: '❤️', ours_by: 'هبة' } });
    const pill = screen.getByTestId(`reaction-pill-${ID}`);
    expect(pill.textContent).toBe('❤️ 2');
    expect(pill.getAttribute('title')).toContain('هبة');
  });

  it('is absent without a reaction', () => {
    chat(TEXT);
    expect(screen.queryByTestId(`reaction-pill-${ID}`)).toBeNull();
  });
});
