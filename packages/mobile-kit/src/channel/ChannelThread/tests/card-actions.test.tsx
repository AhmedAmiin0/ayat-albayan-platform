import type { ChannelCard } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { freshQueryClient, renderWithQuery } from '../../../testing/query';
import { ChannelThread } from '../ChannelThread';
import { channelMessage, channelPage } from '../../testing/channel-fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onWrite(async () => ({}));
jest.mock('../../../lib/http/api', () => ({
  ...jest.requireActual('../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const words = t.studentChannel.cards;
const LESSON = 'b1000000-0000-4000-8000-000000000001';
const REQ = 'b1000000-0000-4000-8000-000000000002';
const DONE = 'b1000000-0000-4000-8000-000000000003';
const AT = '2026-12-20T15:00:00.000Z';
const request = (id: string): ChannelCard => ({
  ...{ type: 'reschedule_request', request_id: id, lesson_id: LESSON, proposed_starts_at: AT },
});
const answer: ChannelCard = {
  ...{ type: 'reschedule_answer', request_id: DONE, lesson_id: LESSON, accepted: false },
  starts_at: AT,
};
const row = (id: string, card: ChannelCard, at: string) =>
  channelMessage({ id, kind: 'card', card, body: '', sender_role: 'system', created_at: at });
const page = channelPage({
  messages: [
    row('r1', request(DONE), '2026-12-17T10:00:00.000Z'),
    row('a1', answer, '2026-12-17T10:05:00.000Z'),
    row('r2', request(REQ), '2026-12-17T10:10:00.000Z'),
  ],
});

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(async ({ path }) =>
    path.endsWith('/presence') ? { enabled: false, peers: [] } : page,
  );
});

test('the teacher answers the open request; an answered one keeps no buttons', async () => {
  const onAccept = jest.fn();
  const onDecline = jest.fn();
  const refs = { audience: 'teacher', studentId: 's1' } as const;
  const cards = { onAccept, onDecline };
  await renderWithQuery(<ChannelThread refs={refs} cards={cards} />, freshQueryClient());
  await screen.findAllByTestId('channel-card');
  expect(screen.getAllByText(words.accept)).toHaveLength(1);
  await fireEvent.press(screen.getByText(words.accept));
  await fireEvent.press(screen.getByText(words.accept));
  await fireEvent.press(screen.getByText(words.decline));
  await fireEvent.press(screen.getByText(words.declineSend));
  expect(onAccept.mock.calls[0]?.[0]).toMatchObject({ request_id: REQ });
  expect(onDecline.mock.calls[0]?.[0]).toMatchObject({ request_id: REQ });
});

test('without card actions (the family) a request shows no buttons', async () => {
  const refs = { audience: 'portal', studentId: 's1' } as const;
  await renderWithQuery(<ChannelThread refs={refs} />, freshQueryClient());
  await screen.findAllByTestId('channel-card');
  expect(screen.queryByText(words.accept)).toBeNull();
});
