import type { StaffTree } from '@ab/client-core';
import type { SaveNumberAnswer } from '@ab/shared';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { SETTINGS } from '@/test/settings-fixture';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import {
  detail,
  lead,
  message,
  PHONE,
  THREAD_LEAD_ID,
} from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { SAVED, UNSAVED } from '@/features/messaging/inbox/testing/unsaved-fixture';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const W = t.inbox.saveNumber;
const CHAT = '/threads/%2B966501234567';

/** Each (max-width: Nrem) query answers as a window this wide in px would (1rem = 16px). */
function viewport(px: number) {
  let width = px;
  const heard = new Set<() => void>();
  const query = (media: string) => {
    const rem = Number(/max-width:\s*([\d.]+)rem/.exec(media)?.[1] ?? 'NaN');
    return {
      get matches() {
        return width <= rem * 16;
      },
      addEventListener: (_type: string, tell: () => void) => heard.add(tell),
      removeEventListener: (_type: string, tell: () => void) => heard.delete(tell),
    };
  };
  vi.stubGlobal('matchMedia', vi.fn(query));
  return (next: number) => {
    width = next;
    heard.forEach((tell) => tell());
  };
}

/** A chat with our own message only; the save makes its number a lead, as the API's view shows. */
async function open(mode: StaffTree) {
  const ours = message({ direction: 'outbound', status: 'sent', lead_id: null });
  mockApi.answer('GET', CHAT, detail([ours], UNSAVED));
  mockApi.answer('GET', '/messaging/templates', []);
  mockApi.answer('GET', '/teachers/me', {});
  mockApi.answer('GET', '/settings', SETTINGS);
  const leads = { items: [lead({ name: null })], total: 1, page: 1, pageSize: 5 };
  mockApi.answer('GET', '/leads', leads);
  mockApi.onWrite(({ path }) => {
    if (path === `${CHAT}/lead`) mockApi.answer('GET', CHAT, detail([ours], SAVED));
    return { lead_id: THREAD_LEAD_ID, created: true };
  });
  renderWithClient(
    <InboxModeContext.Provider value={mode}>
      <ThreadPane phone={PHONE} listSearch={{ page: 1 }} />
    </InboxModeContext.Provider>,
  );
  await screen.findByRole('log', { name: t.messages.log });
}

afterEach(() => {
  vi.unstubAllGlobals();
  mockApi.reset();
});

describe('saving the number of a chat the academy started, in the whole pane', () => {
  it.each([
    ['wide', 1280],
    ['below 900px', 800],
    ['on a phone', 390],
  ])(
    '%s: the words and their icon stand beside «not registered», on no line of their own',
    async (_label, px) => {
      viewport(px);
      await open('sales');
      const save = screen.getByRole('button', { name: W.action });
      expect(within(save).getByText(W.action)).toBeTruthy();
      expect(save.querySelector('svg')).toBeTruthy();
      expect(screen.getByText(t.inbox.unknownNumber).nextElementSibling).toBe(save);
    },
  );

  it('a teacher never sees it', async () => {
    viewport(1280);
    await open('teacher');
    expect(screen.queryByText(W.action)).toBeNull();
  });

  it('wide, the admin: the lead panel stands beside the chat after it', async () => {
    viewport(1280);
    await open('admin');
    expect(screen.queryByRole('complementary', { name: t.inbox.leadPanel })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: W.action }));
    expect(await screen.findByRole('complementary', { name: t.inbox.leadPanel })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(W.done);
    await waitFor(() => expect(screen.queryByText(W.action)).toBeNull());
  });

  it('on a phone, the admin: the lead panel opens from the header after it', async () => {
    viewport(390);
    await open('admin');
    expect(screen.queryByRole('button', { name: t.inbox.leadSheet })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: W.action }));
    expect(await screen.findByRole('button', { name: t.inbox.leadSheet })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(W.done);
  });

  it('a window that crosses 900px while saving still shows it as saving, then its answer', async () => {
    let answer: (given: SaveNumberAnswer) => void = () => undefined;
    const resize = viewport(1280);
    await open('sales');
    mockApi.onWrite(() => new Promise((resolve) => (answer = resolve)));
    fireEvent.click(screen.getByRole('button', { name: W.action }));
    await screen.findByRole('button', { name: t.common.saving });
    act(() => resize(800));
    const chat = within(screen.getByTestId('phone-chat'));
    const saving = chat.getByRole<HTMLButtonElement>('button', { name: t.common.saving });
    expect(saving.disabled).toBe(true);
    await act(async () => answer({ lead_id: THREAD_LEAD_ID, created: true }));
    expect((await chat.findByRole('status')).textContent).toBe(W.done);
    await waitFor(() => expect(chat.queryByText(t.common.saving)).toBeNull());
  });

  it.each([1280, 390])('at %ipx, sales: «register a new student» after it', async (px) => {
    viewport(px);
    await open('sales');
    expect(screen.queryByRole('button', { name: t.inbox.registerNew })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: W.action }));
    expect(await screen.findByRole('button', { name: t.inbox.registerNew })).toBeTruthy();
    expect(screen.getByText(W.done)).toBeTruthy();
  });
});
