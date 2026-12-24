import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t, listKey, ltr } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { cachedList, huda, page, unnamed } from '@/inbox/shared/fixtures';
import { InboxScreen } from '@/inbox/screens/InboxScreen/InboxScreen';
import { mockCall } from '@ab/testing/mock-call';
import { routeParams } from '@/inbox/leads/crm/contacts/testing/route-params';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest
    .requireActual('@/inbox/leads/crm/contacts/testing/route-params')
    .screenRouterMock({ push: (mockHref: string) => mockPush(mockHref) }),
}));
beforeEach(() => {
  routeParams().params = {};
});

beforeEach(() => {
  mockApi.reset('read');
  mockApi.answer('GET', '/chat-lists', []);
  mockApi.answer('GET', '/sales/people', []);
  mockPush.mockReset();
});

/** The tab opens on the threads; these tests are about the new-leads pipeline beside them. */
async function openLeads() {
  await fireEvent.press(await screen.findByRole('tab', { name: t.nav.leads }));
}

test('rows: name, isolated phone, source, status chip; an unnamed lead is titled by its phone', async () => {
  mockApi.onRead(() => page([huda, unnamed], 2));
  await renderWithQuery(<InboxScreen />);
  await openLeads();
  expect(await screen.findByText('هدى سالم')).toBeTruthy();
  expect(screen.getByRole('header', { name: `${t.leads.title} · 2` })).toBeTruthy();
  expect(screen.getByText(ltr('+966 55 214 7730'))).toBeTruthy();
  expect(screen.getByText(ltr('+20 10 1234 5678'))).toBeTruthy();
  expect(screen.getByText('ه', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText(new RegExp(t.enums.leadSource.facebook_ad))).toBeTruthy();
  expect(screen.getAllByText(t.enums.leadStatus.contacted).length).toBeGreaterThan(0);
  expect(
    screen.queryByText(t.common.showing.replace('{shown}', '2').replace('{total}', '2')),
  ).toBeNull();
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({ method: 'GET', path: '/leads?page=1&pageSize=25' }),
  );
});

test('a status pill filters server-side and only the selected pill carries the API total', async () => {
  mockApi.onRead(() => page([huda], 7));
  await renderWithQuery(<InboxScreen />);
  await openLeads();
  await screen.findByText('هدى سالم');
  expect(screen.getByRole('tab', { name: `${t.leads.filterAll} 7` })).toBeTruthy();

  await fireEvent.press(screen.getByRole('tab', { name: t.enums.leadStatus.new }));
  await waitFor(() =>
    expect(mockApi.reads().at(-1)).toEqual(
      expect.objectContaining({
        method: 'GET',
        path: '/leads?status=new&page=1&pageSize=25',
      }),
    ),
  );
  expect(await screen.findByRole('tab', { name: `${t.enums.leadStatus.new} 7` })).toBeTruthy();
  expect(screen.getByRole('tab', { name: t.leads.filterAll })).toBeTruthy();
});

test('search sends q to the API', async () => {
  mockApi.onRead(() => page([huda]));
  await renderWithQuery(<InboxScreen />);
  await openLeads();
  await screen.findByText('هدى سالم');
  const field = screen.getByLabelText(t.leads.searchPlaceholder);
  await fireEvent.changeText(field, ' هدى ');
  await fireEvent(field, 'submitEditing');
  await waitFor(() =>
    expect(mockApi.reads().at(-1)).toEqual(
      expect.objectContaining({
        method: 'GET',
        path: `/leads?q=${encodeURIComponent('هدى')}&page=1&pageSize=25`,
      }),
    ),
  );
});

test('a row opens the lead screen', async () => {
  mockApi.onRead(() => page([huda]));
  await renderWithQuery(<InboxScreen />);
  await openLeads();
  await fireEvent.press(await screen.findByRole('button', { name: /هدى سالم/ }));
  expect(mockPush).toHaveBeenCalledWith('/inbox/a1');
});

test('nothing found: the inbox empty state', async () => {
  mockApi.onRead(() => page([]));
  await renderWithQuery(<InboxScreen />);
  await openLeads();
  expect(await screen.findByRole('header', { name: t.leads.empty })).toBeTruthy();
});

test('failed with nothing saved: error and retry', async () => {
  let failed = false;
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith('/leads') && !failed) {
      failed = true;
      throw new ApiError(500);
    }
    return page([huda]);
  });
  await renderWithQuery(<InboxScreen />);
  await openLeads();
  expect(await screen.findByRole('alert')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText('هدى سالم')).toBeTruthy();
});

test('offline with a saved list: rows stay, no error, and «آخر تحديث» says how old', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(503)));
  const client = createTestQueryClient();
  client.setQueryData(listKey('/leads', { q: '' }), cachedList([huda]));
  await renderWithQuery(<InboxScreen />, client);
  await openLeads();
  expect(screen.getByText('هدى سالم')).toBeTruthy();
  expect(
    await screen.findByText(new RegExp(t.mobile.lastUpdated.replace(' {time}', ''))),
  ).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});
