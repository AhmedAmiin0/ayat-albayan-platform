import { shouldRetryUnanswered, type StaffTree } from '@ab/client-core';
import type { SaveNumberAnswer, ThreadView } from '@ab/shared';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { threadKeys } from '@/features/messaging/inbox/api/keys';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { PHONE, thread, THREAD_LEAD_ID } from '@/features/messaging/inbox/testing/inbox-fixture';
import { SAVED, UNSAVED } from '@/features/messaging/inbox/testing/unsaved-fixture';
import { SaveNumber } from '@/features/messaging/inbox/threads/pane/ThreadPane/SaveNumber';

/** Each test file mocks the client's call() with this one (vi.mock is per file). */
export const mockApi = mockCall({ strict: true });
export const readChat = vi.fn<() => Promise<ThreadView>>();
/** What the pane was told to say; null takes the last words away. */
export const say = vi.fn();

/** The open chat as the pane reads it, a failed read tried again by the web's own rule. */
function Chat({ phone }: { phone: string }) {
  const queryKey = threadKeys.detail(phone);
  const chat = useQuery({ queryKey, queryFn: readChat, retry: shouldRetryUnanswered });
  return chat.data ? <SaveNumber thread={chat.data} onNotice={say} /> : null;
}

interface Opened {
  mode?: StaffTree;
  phone?: string;
  client?: QueryClient;
}

export async function open(
  patch: Partial<ThreadView> = UNSAVED,
  { mode = 'admin', phone = PHONE, client = new QueryClient() }: Opened = {},
) {
  readChat.mockResolvedValue(thread({ ...patch, phone_e164: phone }));
  render(
    <QueryClientProvider client={client}>
      <InboxModeContext value={mode}>
        <Chat phone={phone} />
      </InboxModeContext>
    </QueryClientProvider>,
  );
  await waitFor(() => expect(client.getQueryData(threadKeys.detail(phone))).toBeTruthy());
  return client;
}

/** The API's answer to the save; from then on the chat reads as a lead. */
export const willSave = (created: boolean) =>
  mockApi.onWrite((): SaveNumberAnswer => {
    readChat.mockResolvedValue(thread(SAVED));
    return { lead_id: THREAD_LEAD_ID, created };
  });
export const willFail = (error: Error) => mockApi.onWrite(() => Promise.reject(error));

export const button = () =>
  screen.findByRole<HTMLButtonElement>('button', { name: t.inbox.saveNumber.action });
export const press = async () => fireEvent.click(await button());

export function forget() {
  mockApi.reset();
  readChat.mockReset();
  say.mockReset();
}
