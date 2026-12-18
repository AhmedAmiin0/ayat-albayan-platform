import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { aNote } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { MessageList } from '@/inbox/messages/components/MessageList/MessageList';
import { cachedThread, detail, message, PHONE } from '@/inbox/shared/thread-fixtures';
import type { useThread } from '@/inbox/thread/hooks/use-thread';
import { messageSelection } from '@/inbox/thread/select';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import {
  answerCrm,
  crmClient,
  crmRequests,
  openFromList,
} from '@/inbox/leads/crm/testing/crm-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

type ThreadQuery = ReturnType<typeof useThread>;
const MESSAGES = [
  message({
    id: 'm1',
    direction: 'inbound',
    body: 'السلام عليكم',
    created_at: '2026-12-18T07:00:00Z',
  }),
  message({
    id: 'm2',
    direction: 'outbound',
    body: 'وعليكم السلام',
    created_at: '2026-12-18T07:20:00Z',
  }),
];
const NOTE = { ...aNote().saying('طلبت موعدًا مساءً').build(), created_at: '2026-12-18T07:10:00Z' };
const query = () =>
  ({
    data: cachedThread(detail(MESSAGES)),
    hasNextPage: false,
    isFetchingNextPage: false,
    refetch: jest.fn(),
    fetchNextPage: jest.fn(),
  }) as unknown as ThreadQuery;
const rowIds = () =>
  screen
    .getAllByTestId(/^message-row-/)
    .map((row) => String(row.props.testID).replace('message-row-', ''));

beforeEach(() => {
  mockApi.reset();
  messageSelection.getState().clear();
  crmScope.getState().clear();
  answerCrm(mockApi, { notes: [NOTE] });
});

test('switch off: no note is asked and the log is today’s', async () => {
  await renderWithQuery(<MessageList phone={PHONE} query={query()} />, crmClient({ on: false }));
  openFromList(PHONE);
  expect(rowIds()).toEqual(['m2', 'm1']);
  expect(crmRequests(mockApi)).toEqual([]);
});

test('a note sits in the timeline by its time, labelled «ملاحظة داخلية»', async () => {
  openFromList(PHONE);
  await renderWithQuery(<MessageList phone={PHONE} query={query()} />, crmClient());
  expect(await screen.findByText('طلبت موعدًا مساءً')).toBeTruthy();
  expect(rowIds()).toEqual(['m2', NOTE.id, 'm1']);
  expect(screen.getByText(`${t.crm.inbox.notes.label} · ${t.crm.inbox.notes.hidden}`)).toBeTruthy();
});

test('multi-select never picks a note: no box on it, and a tap on it picks nothing', async () => {
  openFromList(PHONE);
  await renderWithQuery(<MessageList phone={PHONE} query={query()} />, crmClient());
  await screen.findByTestId(`note-${NOTE.id}`);
  messageSelection.getState().begin(PHONE, 'm1');
  await waitFor(() => expect(screen.getAllByRole('checkbox')).toHaveLength(2));
  await fireEvent.press(screen.getByTestId(`note-${NOTE.id}`));
  expect(messageSelection.getState().ids).toEqual(['m1']);
});
