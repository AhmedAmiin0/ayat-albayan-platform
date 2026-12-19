import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import type { MockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { detail, thread } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { asked, forwarded, ours } from './reply.data';

interface OpenChat {
  inboundAt: string;
  teacher: boolean;
}

/** The chat with the three rows above, as the admin or as a teacher. */
export async function openChat(api: MockCall, { inboundAt, teacher }: OpenChat) {
  const data = detail([asked, ours, forwarded], {
    thread: { ...thread, last_inbound_at: inboundAt },
  });
  api.onRead(({ path }) =>
    path === '/messages/gate' ? { open: true, reason: null, queued: 0 } : data,
  );
  const screenUi = teacher ? (
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't1' }}>
      <ThreadScreen />
    </ThreadModeProvider>
  ) : (
    <ThreadScreen />
  );
  await renderWithQuery(screenUi, createTestQueryClient());
  await screen.findByText(asked.body ?? '');
}
export const menu = () => screen.getByTestId('message-menu');
export const strip = () => screen.queryByTestId('reply-strip');
export const box = () => screen.getByLabelText(t.crm.inbox.composer.placeholder);

export async function replyTo(id: string) {
  await fireEvent(screen.getByTestId(`bubble-${id}`), 'longPress');
  await fireEvent.press(within(menu()).getByRole('button', { name: t.inbox.reply.action }));
}
