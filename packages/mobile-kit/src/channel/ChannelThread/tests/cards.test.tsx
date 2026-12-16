import { screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { freshQueryClient, renderWithQuery } from '../../../testing/query';
import { ChannelThread } from '../ChannelThread';
import { channelMessage, channelPage } from '../../testing/channel-fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('../../../lib/http/api', () => ({
  ...jest.requireActual('../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = 'b1000000-0000-4000-8000-000000000001';
const started = { type: 'lesson_started', lesson_id: LESSON, ends_at: '2026-10-27T11:00:00.000Z' };

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
  mockApi.onWrite(() => ({}));
});

test('a lesson card draws as a card among the messages, never as a person bubble', async () => {
  const card = channelMessage({
    ...{ id: 'k1', body: 'بدأت الحلقة', kind: 'card', sender_role: 'system', sender_name: '' },
    card: { ...started, type: 'lesson_started' },
  });
  mockApi.onRead(() => channelPage({ messages: [channelMessage({ body: 'السلام عليكم' }), card] }));
  await renderWithQuery(
    <ChannelThread refs={{ audience: 'portal', studentId: 's1' }} />,
    freshQueryClient(),
  );
  expect(await screen.findByTestId('channel-card')).toBeOnTheScreen();
  expect(screen.getByText(t.studentChannel.cards.lessonStarted)).toBeOnTheScreen();
  expect(screen.queryByTestId('channel-bubble-k1')).toBeNull();
  expect(screen.getByText('السلام عليكم')).toBeOnTheScreen();
});
