import { fireEvent, screen } from '@testing-library/react-native';
import { ltr, pathKey, t } from '@ab/mobile-kit';
import { router } from 'expo-router';
import { InChatProvider, TreeBaseProvider } from '@/core/nav/tree-base';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { FamilyChatButton } from './FamilyChatButton';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const PHONE = '+966552147730';
const NAME = `${t.sales.student.chat} ${ltr('+966 55 214 7730')}`;

beforeEach(() => jest.mocked(router.push).mockClear());

test.each([
  ['', '/inbox/thread/%2B966552147730'],
  ['/sales', '/sales/inbox/thread/%2B966552147730'],
] as const)('tree «%s»: opens the family’s chat inside the app', async (tree, href) => {
  await renderWithQuery(
    <TreeBaseProvider value={tree}>
      <FamilyChatButton phone={PHONE} />
    </TreeBaseProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: NAME }));
  expect(router.push).toHaveBeenCalledWith(href);
});

test('above a chat there is no button: the chat is one back away', async () => {
  await renderWithQuery(
    <InChatProvider>
      <FamilyChatButton phone={PHONE} />
    </InChatProvider>,
  );
  expect(screen.queryByRole('button', { name: NAME })).toBeNull();
});

test('without inbox.read there is no button', async () => {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['students.read'] });
  await renderWithQuery(<FamilyChatButton phone={PHONE} />, client);
  expect(screen.queryByRole('button', { name: NAME })).toBeNull();
});
