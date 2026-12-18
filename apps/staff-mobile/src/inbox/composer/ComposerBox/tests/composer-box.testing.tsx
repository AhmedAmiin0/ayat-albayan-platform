import { currentServerNow } from '@ab/client-core';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { Composer } from '@/inbox/composer/Composer';
import { threadKey } from '@/inbox/thread/hooks/thread-cache';
import { cachedThread, detail, PHONE, thread } from '@/inbox/shared/thread-fixtures';
import { type ThreadMode, ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';

export const minutesAgo = (n: number) =>
  new Date(currentServerNow().getTime() - n * 60_000).toISOString();

/** A chat whose family wrote `minutes` ago (5 by default: the window open). */
export const chatAt = (minutes = 5) => ({ ...thread, last_inbound_at: minutesAgo(minutes) });

/** The composer of one chat, in a mode (admin by default), its thread cached. */
export async function showComposer(mode: ThreadMode = { kind: 'admin' }, at = chatAt()) {
  const client = createTestQueryClient();
  client.setQueryData(threadKey(PHONE), cachedThread(detail([], { thread: at })));
  await renderWithQuery(
    <ThreadModeProvider value={mode}>
      <Composer phone={PHONE} thread={at} lessons={[]} />
    </ThreadModeProvider>,
    client,
  );
}
