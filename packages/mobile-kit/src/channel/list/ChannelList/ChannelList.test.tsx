import { screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { freshQueryClient, renderWithQuery } from '../../../testing/query';
import type { ChannelRef } from '@ab/client-core';
import { useChannel } from '../../channel-api';
import { channelMessage, channelPage } from '../../testing/channel-fixtures';
import { ChannelList } from './ChannelList';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => mockApiFetch(path)));
mockApi.onWrite(() => ({}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('../../../lib/http/api', () => ({
  ...jest.requireActual('../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const refs: ChannelRef = { audience: 'portal', studentId: 's1' };
const actions = { onHold: jest.fn(), onReply: jest.fn(), onReads: jest.fn() };

function List() {
  const query = useChannel(refs);
  return <ChannelList refs={refs} query={query} mode="write" actions={actions} heldId={null} />;
}

const serve = (page: ReturnType<typeof channelPage>) =>
  mockApiFetch.mockReset().mockImplementation(async () => page);

test('no messages: the empty state, no list', async () => {
  serve(channelPage({ messages: [] }));
  await renderWithQuery(<List />, freshQueryClient());
  expect(await screen.findByText(t.studentChannel.empty)).toBeTruthy();
});

test('messages: one row each, and no older button when the page is the last', async () => {
  serve(
    channelPage({
      messages: [
        channelMessage({ id: 'm1', body: 'السلام عليكم' }),
        channelMessage({ id: 'm2', body: 'وعليكم السلام', created_at: '2026-10-27T10:01:00.000Z' }),
      ],
    }),
  );
  await renderWithQuery(<List />, freshQueryClient());
  expect(await screen.findByText('السلام عليكم')).toBeTruthy();
  expect(screen.getByText('وعليكم السلام')).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.studentChannel.older })).toBeNull();
});

test('older pages exist: the older button shows under the rows', async () => {
  serve(channelPage({ has_more: true, messages: [channelMessage({ id: 'm1', body: 'أهلًا' })] }));
  await renderWithQuery(<List />, freshQueryClient());
  expect(await screen.findByText('أهلًا')).toBeTruthy();
  expect(screen.getByRole('button', { name: t.studentChannel.older })).toBeTruthy();
});
