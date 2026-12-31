import { onlineManager } from '@tanstack/react-query';
import { act, cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { UNSAVED } from '@/features/messaging/inbox/testing/unsaved-fixture';
import {
  button,
  forget,
  mockApi,
  open,
  press,
  readChat,
  say,
  willFail,
  willSave,
} from './save-number-harness';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.inbox.saveNumber;
const OTHER = '+966507654321';
const never = () => new Promise<never>(() => undefined);
const noAnswer = () => Promise.reject(new TypeError('Failed to fetch'));

afterEach(() => {
  vi.useRealTimers();
  onlineManager.setOnline(true);
  forget();
});

describe('the save ends with its own answer, however long the chat takes to be read again', () => {
  it.each([
    ['a refusal, and the re-read hangs', new ApiError(409, { code: 'own_number' }), never],
    ['no answer, and the re-read fails too', new TypeError('Failed to fetch'), noAnswer],
  ])('%s: the button is back at once', async (_label, error, reread) => {
    await open();
    readChat.mockImplementation(reread);
    willFail(error);
    await press();
    await waitFor(() => expect(readChat).toHaveBeenCalledTimes(2));
    expect((await button()).disabled).toBe(false);
  });

  it.each([
    ['hangs', never],
    ['fails', noAnswer],
  ])('saved, and the re-read %s: the row goes and never comes back', async (_label, reread) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const client = await open();
    willSave(true);
    await press();
    readChat.mockImplementation(reread);
    await waitFor(() => expect(readChat).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
    // Past the last of the web's three more tries.
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(screen.queryByRole('button')).toBeNull();
    // The window crosses 900px: the row is mounted anew over the same old chat.
    cleanup();
    await open(UNSAVED, { client });
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('a press that cannot reach the API', () => {
  it('offline: refused at once with the general words, never kept waiting', async () => {
    await open();
    mockApi.onWrite(noAnswer);
    onlineManager.setOnline(false);
    await press();
    await waitFor(() =>
      expect(say).toHaveBeenLastCalledWith({ tone: 'error', message: t.common.error }),
    );
    expect((await button()).disabled).toBe(false);
  });
});

describe('two chats', () => {
  it('while one saves, the button of the next says what it does and can be pressed', async () => {
    const client = await open();
    mockApi.onWrite(never);
    await press();
    await screen.findByRole('button', { name: t.common.saving });
    cleanup();
    await open(UNSAVED, { client, phone: OTHER });
    const next = await button();
    expect([next.textContent, next.disabled]).toEqual([W.action, false]);
    await press();
    await screen.findByRole('button', { name: t.common.saving });
    expect(mockApi.writes().map((w) => w.path)).toEqual([
      '/threads/%2B966501234567/lead',
      `/threads/${encodeURIComponent(OTHER)}/lead`,
    ]);
  });
});
