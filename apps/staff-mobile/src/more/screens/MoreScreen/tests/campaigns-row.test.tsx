import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { MoreScreen } from '@/more/screens/MoreScreen/MoreScreen';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const TITLE = t.crm.campaigns.title;
const has = (key: string) => (permission: string) => permission === key;

const clientWith = (on: boolean) => {
  const client = createTestQueryClient();
  seedPublicConfig(client, { crm_broadcasts_enabled: on });
  return client;
};

test('campaigns off: no «الحملات» row, even with broadcast.send', async () => {
  await renderWithQuery(<MoreScreen admin can={has('broadcast.send')} />, clientWith(false));
  expect(screen.queryByRole('button', { name: TITLE })).toBeNull();
});

test('campaigns on without broadcast.send: no row', async () => {
  await renderWithQuery(<MoreScreen admin can={has('inbox.read')} />, clientWith(true));
  expect(screen.queryByRole('button', { name: TITLE })).toBeNull();
});

test('campaigns on with broadcast.send: the row opens the list', async () => {
  await renderWithQuery(<MoreScreen admin can={has('broadcast.send')} />, clientWith(true));
  await fireEvent.press(screen.getByRole('button', { name: TITLE }));
  expect(router.push).toHaveBeenCalledWith('/more/campaigns');
});

test('a base role that is not admin never sees the row, even with the key', async () => {
  await renderWithQuery(<MoreScreen can={has('broadcast.send')} />, clientWith(true));
  expect(screen.queryByRole('button', { name: TITLE })).toBeNull();
});
