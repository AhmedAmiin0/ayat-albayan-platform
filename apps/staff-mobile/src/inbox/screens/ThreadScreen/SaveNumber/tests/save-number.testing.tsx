import type { ThreadView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { SaveNumber } from '@/inbox/screens/ThreadScreen/SaveNumber';
import { unsaved } from '@/inbox/screens/ThreadScreen/tests/unsaved.data';
import { cachedThread, detail, PHONE } from '@/inbox/shared/thread-fixtures';
import { ChatActionsContext, useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { type ThreadCache, threadKey } from '@/inbox/thread/hooks/thread-cache';
import { type ThreadMode, ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { createTestQueryClient, renderWithQuery } from '@/test/query';

/** What the chat's notice line was told. */
export const say = jest.fn();
/** The chat read again; it answers the same row unless a test says otherwise. */
export const readChat = jest.fn<Promise<ThreadCache>, []>();

export const button = () => screen.getByRole('button', { name: t.inbox.saveNumber.action });
export const busyButton = () => screen.findByRole('button', { name: t.common.saving });

export const cacheOf = (patch: Partial<ThreadView> = {}): ThreadCache =>
  cachedThread(detail([], { thread: { ...unsaved, ...patch } }));

interface ChatProps {
  phone: string;
  data: ThreadCache | undefined;
}

function Chat({ phone, data }: ChatProps) {
  useQuery({
    queryKey: threadKey(phone),
    queryFn: readChat,
    enabled: data !== undefined,
    staleTime: Infinity,
  });
  return (
    <ChatActionsContext value={{ ...useChatActions(), say }}>
      <SaveNumber phone={phone} data={data} />
    </ChatActionsContext>
  );
}

interface Opened {
  mode?: ThreadMode;
  phone?: string;
  client?: ReturnType<typeof createTestQueryClient>;
}

/** The button in a chat the server answered as `data`. */
export async function show(
  data: ThreadCache | undefined,
  { mode = { kind: 'admin' }, phone = PHONE, client = createTestQueryClient() }: Opened = {},
) {
  client.setQueryData(threadKey(phone), data);
  if (data) readChat.mockResolvedValue(data);
  await renderWithQuery(
    <ThreadModeProvider value={mode}>
      <Chat phone={phone} data={data} />
    </ThreadModeProvider>,
    client,
  );
  return client;
}

export function forget() {
  say.mockReset();
  readChat.mockReset();
}
