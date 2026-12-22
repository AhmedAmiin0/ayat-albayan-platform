import { ApiError } from '@ab/client-core';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  COLLEAGUE,
  contactsClient,
  ID,
  ME,
  pageOf,
  rowOf,
  tagOf,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canDismiss: () => true, push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const B = t.crm.contacts.phone.bulk;
const ROWS = [rowOf(), rowOf({ id: ID(2), name: 'أبو ريان', phones: ['+966500000102'] })];

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { page: pageOf(ROWS) });
});

async function pickBoth(keys?: readonly string[]) {
  await renderWithQuery(<ContactsScreen />, contactsClient(keys ? { role: 'sales', keys } : {}));
  await screen.findByText('أم يوسف');
  await fireEvent.press(screen.getByTestId('contacts-menu'));
  await fireEvent.press(screen.getByRole('button', { name: t.crm.contacts.phone.menu.select }));
  for (const box of await screen.findAllByTestId('contact-pick')) await fireEvent.press(box);
}

const openAssign = async () => {
  await fireEvent.press(screen.getByRole('button', { name: B.assign }));
  return within(await screen.findByTestId('contacts-bulk-sheet'));
};

test('«إليّ» with inbox.assign alone, then the contacts people and nobody', async () => {
  await pickBoth(['contacts.read', 'inbox.assign']);
  const sheet = await openAssign();
  expect(sheet.getByRole('radio', { name: B.toMe })).toBeTruthy();
  expect(await sheet.findByRole('radio', { name: COLLEAGUE.name })).toBeTruthy();
  expect(sheet.getByRole('radio', { name: B.toNobody })).toBeTruthy();
  expect(mockApi.reads().some((r) => r.path.startsWith('/sales/people'))).toBe(false);
});

test('with inbox.claim alone: only «إليّ»; a colleague’s contact is named with «owned»', async () => {
  mockApi.answer('POST', '/crm/contacts/bulk/assign', {
    done: [ID(1)],
    skipped: [{ id: ID(2), reason: 'owned' }],
  });
  await pickBoth(['contacts.read', 'inbox.claim']);
  const sheet = await openAssign();
  expect(sheet.queryByRole('radio', { name: COLLEAGUE.name })).toBeNull();
  await fireEvent.press(sheet.getByRole('radio', { name: B.toMe }));
  await fireEvent.press(sheet.getByRole('button', { name: B.apply }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ body: { ids: [ID(1), ID(2)], profile_id: ME } }),
    ),
  );
  const owned = `أبو ريان: ${t.crm.contacts.common.skip.owned}`;
  await fireEvent.press(
    await screen.findByRole('button', { name: B.skippedOpen.replace('{n}', '1') }),
  );
  expect(await screen.findByText(owned)).toBeTruthy();
});

test('a refused action says why inside the open sheet', async () => {
  mockApi.onWrite(async () => {
    throw new ApiError(500, { code: 'boom' });
  });
  await pickBoth();
  const sheet = await openAssign();
  await fireEvent.press(sheet.getByRole('radio', { name: B.toMe }));
  await fireEvent.press(sheet.getByRole('button', { name: B.apply }));
  expect(await sheet.findByText(t.crm.contacts.common.errors.failed)).toBeTruthy();
});

test('merge: each choice shows its masked number, and the sheet says what stays', async () => {
  await pickBoth();
  await fireEvent.press(screen.getByRole('button', { name: B.merge }));
  const sheet = within(await screen.findByTestId('contacts-bulk-sheet'));
  expect(sheet.getByRole('radio', { name: /أم يوسف · .*0101/ })).toBeTruthy();
  expect(sheet.getByRole('radio', { name: /أبو ريان · .*0102/ })).toBeTruthy();
  expect(sheet.getByText(B.mergeWarn)).toBeTruthy();
});

test('adding to a chat list makes the inbox’s lists and chats stale', async () => {
  mockApi.answer('GET', '/chat-lists', [{ id: ID(7), name: 'متابعة', count: 0 }]);
  mockApi.answer('POST', '/crm/contacts/bulk/list', { done: [ID(1), ID(2)], skipped: [] });
  const client = contactsClient();
  client.setQueryData(['threads', 'all'], { items: [] });
  await renderWithQuery(<ContactsScreen />, client);
  await screen.findByText('أم يوسف');
  await fireEvent.press(screen.getByTestId('contacts-menu'));
  await fireEvent.press(screen.getByRole('button', { name: t.crm.contacts.phone.menu.select }));
  for (const box of await screen.findAllByTestId('contact-pick')) await fireEvent.press(box);
  await fireEvent.press(screen.getByRole('button', { name: B.list }));
  const sheet = within(await screen.findByTestId('contacts-bulk-sheet'));
  await fireEvent.press(await sheet.findByRole('radio', { name: 'متابعة' }));
  const lists = () => mockApi.reads().filter((r) => r.path === '/chat-lists').length;
  const before = lists();
  await fireEvent.press(sheet.getByRole('button', { name: B.apply }));
  await waitFor(() => expect(client.getQueryState(['threads', 'all'])?.isInvalidated).toBe(true));
  expect(lists()).toBeGreaterThan(before);
});

test('a tags read that failed says so with a retry, never «no choices»', async () => {
  const failing = { then: (_ok: unknown, fail: (e: Error) => void) => fail(new TypeError('down')) };
  mockApi.answer('GET', '/crm/tags', failing);
  await pickBoth();
  await fireEvent.press(screen.getByRole('button', { name: B.addTag }));
  const sheet = within(await screen.findByTestId('contacts-bulk-sheet'));
  expect(await sheet.findByText(t.common.loadFailed)).toBeTruthy();
  expect(sheet.queryByText(t.crm.contacts.phone.noChoices)).toBeNull();
  mockApi.answer('GET', '/crm/tags', { items: [tagOf()] });
  await fireEvent.press(sheet.getByRole('button', { name: t.mobile.retry }));
  expect(await sheet.findByRole('radio', { name: tagOf().name })).toBeTruthy();
});
