import { fireEvent, screen } from '@testing-library/react-native';
import { FlatList } from 'react-native';
import { renderWithQuery } from '@/test/query';
import { MessageList } from '@/inbox/messages/components/MessageList/MessageList';
import { cachedThread, detail, message, PHONE } from '@/inbox/shared/thread-fixtures';
import type { useThread } from '@/inbox/thread/hooks/use-thread';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(async () => ({ id: 'u1', role: 'admin', permissions: [] }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

type ThreadQuery = ReturnType<typeof useThread>;
const ROWS = [message({ id: 'a', direction: 'inbound', body: 'نص' })];
const query = () =>
  ({
    data: cachedThread(detail(ROWS)),
    hasNextPage: false,
    isFetchingNextPage: false,
    refetch: jest.fn(),
    fetchNextPage: jest.fn(),
  }) as unknown as ThreadQuery;
const list = () => screen.getByTestId('message-list');
const sized = (height: number) =>
  fireEvent(list(), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 360, height } } });
const scrolled = (y: number) =>
  fireEvent.scroll(list(), {
    nativeEvent: {
      contentOffset: { x: 0, y },
      layoutMeasurement: { width: 360, height: 400 },
      contentSize: { width: 360, height: 2000 },
    },
  });

let toOffset: jest.SpyInstance;
beforeEach(() => {
  toOffset = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => undefined);
});
afterEach(() => toOffset.mockRestore());

test('the composer grows (the list shrinks) at the newest: back to offset 0, whole', async () => {
  await renderWithQuery(<MessageList phone={PHONE} query={query()} />);
  await sized(400);
  await scrolled(12);
  toOffset.mockClear();
  await sized(320);
  expect(toOffset).toHaveBeenCalledWith({ offset: 0, animated: false });
});

test('a reader up in older messages is left where she is', async () => {
  await renderWithQuery(<MessageList phone={PHONE} query={query()} />);
  await sized(400);
  await scrolled(900);
  toOffset.mockClear();
  await sized(320);
  expect(toOffset).not.toHaveBeenCalled();
});

test('the same height again (a re-layout) moves nothing', async () => {
  await renderWithQuery(<MessageList phone={PHONE} query={query()} />);
  await sized(400);
  toOffset.mockClear();
  await sized(400);
  expect(toOffset).not.toHaveBeenCalled();
});
