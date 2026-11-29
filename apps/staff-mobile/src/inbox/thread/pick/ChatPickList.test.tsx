import type { ThreadView } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t, AppText } from '@ab/mobile-kit';
import { thread } from '@/inbox/shared/thread-fixtures';
import { renderWithQuery } from '@/test/query';
import { ChatPickList } from './ChatPickList';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const rows: ThreadView[] = [
  { ...thread, phone_e164: '+201000000001', display_name: 'Umm Sara' },
  { ...thread, phone_e164: '+201000000002', display_name: 'Abu Khalid' },
];
const page = (items: ThreadView[]) => ({ items, total: items.length, page: 1, pageSize: 25 });
const renderItem = ({ item }: { item: ThreadView }) => <AppText>{item.display_name ?? ''}</AppText>;

beforeEach(() => mockApi.reset('read'));

test('the newest chats from GET /threads, without the excluded one', async () => {
  mockApi.onRead(() => page(rows));
  await renderWithQuery(
    <ChatPickList renderItem={renderItem} exclude={(th) => th.phone_e164 === '+201000000002'} />,
  );
  expect(await screen.findByText('Umm Sara')).toBeTruthy();
  expect(screen.queryByText('Abu Khalid')).toBeNull();
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({ method: 'GET', path: '/threads?page=1&pageSize=25' }),
  );
});

test('searching asks the server by name or number', async () => {
  mockApi.onRead(() => page(rows));
  await renderWithQuery(<ChatPickList renderItem={renderItem} exclude={() => false} />);
  await screen.findByText('Umm Sara');
  const field = screen.getByLabelText(t.inbox.forward.search);
  await fireEvent.changeText(field, 'خالد');
  await fireEvent(field, 'submitEditing');
  await waitFor(() =>
    expect(
      mockApi
        .reads()
        .map((r): [string] => [r.path])
        .some(([p]) => p.includes('search=')),
    ).toBe(true),
  );
});

test('no chat matches: the empty note', async () => {
  mockApi.onRead(() => page([]));
  await renderWithQuery(<ChatPickList renderItem={renderItem} exclude={() => false} />);
  expect(await screen.findByText(t.inbox.forward.empty)).toBeTruthy();
});

test('a failed read offers a retry', async () => {
  mockApi.onRead(() => Promise.reject(new Error('offline')));
  await renderWithQuery(<ChatPickList renderItem={renderItem} exclude={() => false} />);
  expect(await screen.findByText(t.common.error)).toBeTruthy();
});
