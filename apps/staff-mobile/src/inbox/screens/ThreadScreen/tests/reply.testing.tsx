import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import type { MockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { detail, message, thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';

export const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();
export const asked = message({
  id: uid('m1'),
  direction: 'inbound',
  status: 'delivered',
  body: 'السلام عليكم\nأريد تسجيل ابنتي',
  replyable: true,
  forwardable: true,
  created_at: minutesAgo(10),
});
export const ours = message({
  id: uid('m2'),
  body: 'أهلًا وسهلًا',
  status: 'sent',
  replyable: true,
  created_at: minutesAgo(8),
});
export const forwarded = message({
  id: uid('m3'),
  body: 'رابط الحلقة',
  status: 'sent',
  forwarded: true,
  created_at: minutesAgo(6),
});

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
export const box = () => screen.getByLabelText(t.inbox.composer.placeholder);

export async function replyTo(id: string) {
  await fireEvent(screen.getByTestId(`bubble-${id}`), 'longPress');
  await fireEvent.press(within(menu()).getByRole('button', { name: t.inbox.reply.action }));
}
