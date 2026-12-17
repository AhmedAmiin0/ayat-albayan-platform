import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { t } from '../../lib/i18n/i18n';
import { freshQueryClient, renderWithQuery } from '../../testing/query';
import { ChannelScreen } from './ChannelScreen';
import { channelMessage, channelPage } from '../testing/channel-fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onWrite(async () => ({}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('../../lib/http/api', () => ({
  ...jest.requireActual('../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const page = channelPage({
  student_name: 'يوسف',
  messages: [
    channelMessage({ id: 'm1', sender_name: 'فاطمة', sender_role: 'teacher' }),
    channelMessage({ id: 'm2', sender_name: 'زهراء', sender_role: 'sales' }),
  ],
});

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(async ({ path }) =>
    path.endsWith('/presence') ? { enabled: false, peers: [] } : page,
  );
});

test('the family’s head: the app’s title with the student, the people, «أنت» last', async () => {
  const refs = { audience: 'portal', studentId: 's1' } as const;
  await renderWithQuery(<ChannelScreen refs={refs} title="المحادثة" />, freshQueryClient());
  expect(await screen.findByText('المحادثة · يوسف')).toBeTruthy();
  expect(screen.getByTestId('channel-people')).toHaveTextContent(
    ['زهراء', 'فاطمة', t.studentChannel.you].join(t.studentChannel.namesJoin),
  );
});

test('the API’s members name the people, teacher first, whoever spoke', async () => {
  const participants = [
    { name: 'أبرار', role: 'teacher', me: false },
    { name: 'أم يوسف', role: 'guardian', me: true },
    { name: 'سارة', role: 'sales', me: false },
  ] as const;
  mockApi.onRead(async ({ path }) =>
    path.endsWith('/presence')
      ? { enabled: false, peers: [] }
      : { ...page, participants: participants.map((x) => ({ ...x })) },
  );
  const refs = { audience: 'portal', studentId: 's1' } as const;
  await renderWithQuery(<ChannelScreen refs={refs} />, freshQueryClient());
  expect(await screen.findByTestId('channel-people')).toHaveTextContent(
    ['أبرار', 'سارة', t.studentChannel.you].join(t.studentChannel.namesJoin),
  );
});

test('staff: the student’s name is the title', async () => {
  const refs = { audience: 'teacher', studentId: 's1' } as const;
  await renderWithQuery(<ChannelScreen refs={refs} />, freshQueryClient());
  expect(await screen.findByRole('header', { name: 'يوسف' })).toBeTruthy();
});

test('a banner slot under the head (the room’s live lesson)', async () => {
  const refs = { audience: 'portal', studentId: 's1' } as const;
  const banner = <Text testID="live-banner">الحلقة الآن</Text>;
  await renderWithQuery(<ChannelScreen refs={refs} banner={banner} />, freshQueryClient());
  expect(await screen.findByTestId('live-banner')).toBeTruthy();
});

test('the card actions reach the thread: a request offers the teacher her answers', async () => {
  const card = { type: 'reschedule_request', request_id: 'r1', lesson_id: 'l1' } as const;
  const row = channelMessage({
    ...{ id: 'k1', kind: 'card', body: '', sender_role: 'system' },
    card: { ...card, proposed_starts_at: '2026-12-20T15:00:00.000Z' },
  });
  mockApi.onRead(async ({ path }) =>
    path.endsWith('/presence') ? { enabled: false, peers: [] } : { ...page, messages: [row] },
  );
  const onAccept = jest.fn();
  const cards = { onAccept, onDecline: jest.fn() };
  const refs = { audience: 'teacher', studentId: 's1' } as const;
  await renderWithQuery(<ChannelScreen refs={refs} cards={cards} />, freshQueryClient());
  await fireEvent.press(await screen.findByText(t.studentChannel.cards.accept));
  await fireEvent.press(screen.getByText(t.studentChannel.cards.accept));
  expect(onAccept).toHaveBeenCalledTimes(1);
});
