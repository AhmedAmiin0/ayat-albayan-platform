import type { MessageView } from '@ab/shared';
import { screen, within } from '@testing-library/react-native';
import { pathKey } from '@ab/mobile-kit';
import { ChatActionsContext, type ChatActions } from '@/inbox/thread/hooks/chat-actions';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { seedFullAccess } from '@/test/staff-me';
import { PHONE, thread } from '@/inbox/shared/thread-fixtures';
import { MessageMenu } from '@/inbox/messages/components/MessageMenu';

interface MenuSpies {
  actions: ChatActions;
  onClose: jest.Mock;
  onMoreEmoji: jest.Mock;
}

interface Setup {
  role?: 'admin' | 'sales';
  /** Signed in without inbox.send: may not delete from the platform. */
  noSend?: boolean;
  canSend?: boolean;
  reactable?: boolean;
}

/** The admin chat's actions, each a spy; the window open unless the test closes it. */
function spies({ canSend = true, reactable = true }: Setup): MenuSpies {
  const actions: ChatActions = {
    ...{ enabled: true, reply: null, setReply: jest.fn(), editing: null, editSession: null },
    ...{ startEdit: jest.fn(), cancelEdit: jest.fn(), editSent: jest.fn(), canSend },
    ...{ threadName: thread.display_name, openMenu: jest.fn(), openForward: jest.fn() },
    ...{ forwardMany: jest.fn() },
    ...{ showCopy: jest.fn() },
    ...{ notice: null, say: jest.fn(), reactable: () => reactable, react: jest.fn() },
    ...{ openReactors: jest.fn(), openFailed: jest.fn() },
  };
  return { actions, onClose: jest.fn(), onMoreEmoji: jest.fn() };
}

export async function openMenu(m: MessageView, setup: Setup = {}): Promise<MenuSpies> {
  const s = spies(setup);
  const client = createTestQueryClient();
  seedFullAccess(client, setup.role ?? 'admin');
  if (setup.noSend) client.setQueryData(pathKey('/auth/me'), { role: 'sales', permissions: [] });
  await renderWithQuery(
    <ThreadModeProvider value={{ kind: 'admin' }}>
      <ChatActionsContext value={s.actions}>
        <MessageMenu
          message={m}
          phone={PHONE}
          at={300}
          onClose={s.onClose}
          onMoreEmoji={s.onMoreEmoji}
        />
      </ChatActionsContext>
    </ThreadModeProvider>,
    client,
  );
  return s;
}

/** The menu's rows by spoken name, top to bottom. */
export const rows = (): string[] =>
  within(screen.getByTestId('message-menu'))
    .getAllByRole('button')
    .map((b) => String(b.props.accessibilityLabel));
