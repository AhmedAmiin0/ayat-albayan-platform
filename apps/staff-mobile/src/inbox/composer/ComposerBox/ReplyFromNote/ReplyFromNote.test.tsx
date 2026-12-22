import type { MessageView } from '@ab/shared';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { inbound, NOW, thread } from '@/inbox/shared/thread-fixtures';
import { ChatActionsContext, useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { ReplyFromNote } from './index';

const text = t.inbox.line.replyFrom.replace('{line}', t.enums.waLine.notifications);
const answered = {
  ...thread,
  last_inbound_at: new Date(NOW.getTime() - 5 * 60_000).toISOString(),
  reply_line: 'notifications' as const,
};

function Note({ editing }: { editing: MessageView | null }) {
  const actions = useChatActions();
  return (
    <ChatActionsContext value={{ ...actions, editing }}>
      <ReplyFromNote thread={answered} />
    </ChatActionsContext>
  );
}

beforeEach(() => fakeNow(NOW));

test('a reply that leaves from the notifications number says so', async () => {
  await renderWithQuery(<Note editing={null} />);
  expect(screen.getByText(text)).toBeTruthy();
});

test('no note while correcting: it leaves from the number of its original', async () => {
  await renderWithQuery(<Note editing={inbound} />);
  expect(screen.queryByText(text)).toBeNull();
});
