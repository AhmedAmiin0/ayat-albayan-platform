import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  contactsRequests,
  ID,
  pageOf,
  rowOf,
  tagOf,
  TAG_ID,
  viewOf,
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

const C = t.crm.contacts.common;
const lists = () => mockApi.reads().filter((r) => r.path.startsWith('/crm/contacts?'));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test.each(['admin', 'sales'] as const)(
  'switch off (%s): nothing shows, no contacts read',
  async (role) => {
    answerContacts(mockApi);
    await renderWithQuery(<ContactsScreen />, contactsClient({ on: false, role }));
    expect(await screen.findByText(t.crm.contacts.phone.off)).toBeTruthy();
    expect(screen.queryByTestId('contacts-list')).toBeNull();
    expect(contactsRequests(mockApi)).toEqual([]);
  },
);

test('switch on, a teacher (whatever the keys): nothing shows, no contacts read', async () => {
  answerContacts(mockApi);
  const keys = ['contacts.read', 'contacts.edit'];
  await renderWithQuery(<ContactsScreen />, contactsClient({ role: 'teacher', keys }));
  expect(await screen.findByText(t.crm.contacts.phone.off)).toBeTruthy();
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('without contacts.read: nothing shows, no contacts read', async () => {
  answerContacts(mockApi);
  await renderWithQuery(<ContactsScreen />, contactsClient({ role: 'sales', keys: [] }));
  expect(await screen.findByText(t.crm.contacts.phone.off)).toBeTruthy();
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('the views with their counts, then the saved ones; a chip asks its view', async () => {
  answerContacts(mockApi, { views: [viewOf()] });
  await renderWithQuery(<ContactsScreen />, contactsClient());
  expect(await screen.findByRole('tab', { name: new RegExp(C.views.all) })).toBeTruthy();
  expect(await screen.findByText(/1506/)).toBeTruthy();
  expect(screen.getByText(/40/)).toBeTruthy();
  expect(screen.getByRole('tab', { name: new RegExp(C.views.guardians) })).toBeTruthy();
  expect(screen.getByRole('tab', { name: new RegExp(C.views.unowned) })).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: new RegExp(C.views.unowned) }));
  await waitFor(() => expect(lists().some((r) => r.path.includes('view=unowned'))).toBe(true));
  await fireEvent.press(await screen.findByRole('tab', { name: 'متابعة' }));
  await waitFor(() => expect(lists().some((r) => r.path.includes('view=leads'))).toBe(true));
});

test('a row: name, masked number, type, stage, tag on its tone, owner and day', async () => {
  const row = rowOf({ tag_ids: [TAG_ID], owner: { id: ID(9), name: 'زهراء' } });
  answerContacts(mockApi, { page: pageOf([row]), tags: [tagOf()] });
  await renderWithQuery(<ContactsScreen />, contactsClient());
  const shown = within(await screen.findByTestId('contact-row'));
  expect(shown.getByText('أم يوسف')).toBeTruthy();
  expect(shown.getByText(/•••/)).toBeTruthy();
  expect(shown.getByTestId('contact-type')).toHaveTextContent(C.types.lead);
  expect(shown.getByTestId('contact-stage')).toHaveTextContent(t.enums.leadStatus.new);
  expect(shown.getByTestId('contact-tag')).toHaveTextContent('إعلان');
  expect(shown.getByText(/زهراء/)).toBeTruthy();
});

test('one LazyList: the next keyset page is asked with the cursor at the end', async () => {
  answerContacts(mockApi, { page: pageOf([rowOf()], 'cur-2') });
  const second = rowOf({ id: ID(2), name: 'أبو ريان' });
  mockApi.answer('GET', '/crm/contacts?view=all&limit=25&cursor=cur-2', pageOf([second]));
  await renderWithQuery(<ContactsScreen />, contactsClient());
  await screen.findByText('أم يوسف');
  await fireEvent(screen.getByTestId('contacts-list'), 'onEndReached');
  expect(await screen.findByText('أبو ريان')).toBeTruthy();
  expect(lists().map((r) => r.path)).toEqual([
    '/crm/contacts?view=all&limit=25',
    '/crm/contacts?view=all&limit=25&cursor=cur-2',
  ]);
});

test('a tap opens the contact in this tree; the search asks on the keyboard key', async () => {
  answerContacts(mockApi, { page: pageOf([rowOf()]) });
  await renderWithQuery(<ContactsScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: /أم يوسف/ }));
  expect(router.push).toHaveBeenCalledWith(`/more/contacts/${ID(1)}`);
  const box = screen.getByLabelText(t.crm.contacts.phone.list.search);
  await fireEvent.changeText(box, 'يوسف');
  await fireEvent(box, 'submitEditing');
  await waitFor(() => expect(lists().some((r) => r.path.includes('q='))).toBe(true));
});
