import { fireEvent, screen } from '@testing-library/react-native';
import { pathKey, palette } from '@ab/mobile-kit';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { InChatProvider, TreeBaseProvider } from '@/core/nav/tree-base';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { ChatButton } from '@/inbox/shared/ChatButton/ChatButton';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const PHONE = '+966500000001';
const LABEL = 'chat';

beforeEach(() => jest.mocked(router.push).mockClear());

test.each([
  ['', '/inbox/thread/%2B966500000001'],
  ['/sales', '/sales/inbox/thread/%2B966500000001'],
  ['/assistant', '/assistant/inbox/thread/%2B966500000001'],
] as const)('tree «%s»: opens the chat with this number inside the app', async (tree, href) => {
  await renderWithQuery(
    <TreeBaseProvider value={tree}>
      <ChatButton phone={PHONE} label={LABEL} />
    </TreeBaseProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: LABEL }));
  expect(router.push).toHaveBeenCalledWith(href);
});

test('onLeave runs before the chat opens (a sheet closes first)', async () => {
  const order: string[] = [];
  jest.mocked(router.push).mockImplementation(() => order.push('push'));
  await renderWithQuery(
    <ChatButton phone={PHONE} label={LABEL} onLeave={() => order.push('leave')} />,
  );
  await fireEvent.press(screen.getByRole('button', { name: LABEL }));
  expect(order).toEqual(['leave', 'push']);
});

test('the accessible name may differ from the visible label', async () => {
  await renderWithQuery(<ChatButton phone={PHONE} label={LABEL} accessibilityLabel="spoken" />);
  expect(screen.getByRole('button', { name: 'spoken' })).toBeTruthy();
});

test('primary is filled, the default outlined', async () => {
  await renderWithQuery(<ChatButton phone={PHONE} label={LABEL} primary />);
  const style = StyleSheet.flatten(screen.getByRole('button', { name: LABEL }).props.style);
  expect(style).toMatchObject({ backgroundColor: palette.light.lapisFill });
});

test('above a chat there is no button: the chat is one back away', async () => {
  await renderWithQuery(
    <InChatProvider>
      <ChatButton phone={PHONE} label={LABEL} />
    </InChatProvider>,
  );
  expect(screen.queryByRole('button', { name: LABEL })).toBeNull();
});

test.each([null, undefined, ''])('without a phone (%s) there is no button', async (phone) => {
  await renderWithQuery(<ChatButton phone={phone} label={LABEL} />);
  expect(screen.queryByRole('button', { name: LABEL })).toBeNull();
});

test('without inbox.read there is no button', async () => {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['students.read'] });
  await renderWithQuery(<ChatButton phone={PHONE} label={LABEL} />, client);
  expect(screen.queryByRole('button', { name: LABEL })).toBeNull();
});
