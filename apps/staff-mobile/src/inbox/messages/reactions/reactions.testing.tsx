import { z } from 'zod';
import type { MessageView, ThreadDetail } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { ChatActionsProvider } from '@/inbox/thread/components/ChatActionsProvider';
import { ChatNotice } from '@/inbox/thread/components/ChatNotice';
import { threadKey, type ThreadCache } from '@/inbox/thread/hooks/thread-cache';
import { MessageBubble } from '@/inbox/messages/components/MessageBubble';
import { message, PHONE, thread } from '@/inbox/shared/thread-fixtures';

export const ID = 'b1111111-1111-4111-8111-111111111111';
export const PATH = `/threads/${encodeURIComponent(PHONE)}/messages/${ID}/reaction`;
const now = new Date().toISOString();
export const open = { ...thread, reactable: true, session_open: true, last_inbound_at: now };
export const text = message({
  id: ID,
  lead_id: null,
  direction: 'inbound',
  status: 'delivered',
  body: 'السلام عليكم',
  replyable: true,
  created_at: now,
});

/** The bubble as the chat screen draws it: from the thread cache, so an optimistic change shows. */
function Cached({ id }: { id: string }) {
  const { data } = useQuery<ThreadCache>({
    queryKey: threadKey(PHONE),
    queryFn: () => new Promise(() => undefined),
    enabled: false,
  });
  const m = data?.pages[0]?.messages.find((x) => x.id === id);
  return m ? <MessageBubble message={m} phone={PHONE} /> : null;
}

export async function chat(m: MessageView, th = open) {
  const page: ThreadDetail = {
    thread: th,
    messages: [m],
    has_more: false,
    lessons: [],
    people: { guardian: null, lead: null, students: [] },
  };
  const client = createTestQueryClient();
  client.setQueryData<ThreadCache>(threadKey(PHONE), { pages: [page], pageParams: [null] });
  return renderWithQuery(
    <ChatActionsProvider phone={PHONE} thread={th}>
      <Cached id={m.id} />
      <ChatNotice />
    </ChatActionsProvider>,
    client,
  );
}
export const hold = async (id = ID) => fireEvent(screen.getByTestId(`bubble-${id}`), 'longPress');
export const bar = () => within(screen.getByTestId('reaction-bar'));

export const emojiOf = (body: unknown) => z.object({ emoji: z.string() }).parse(body).emoji;
