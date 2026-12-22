import { fireEvent, screen, waitFor } from '@testing-library/react-native';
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

const F = t.crm.contacts.phone.filters;
const L = t.crm.contacts.phone.list;
const lists = () => mockApi.reads().filter((r) => r.path.startsWith('/crm/contacts?'));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { views: [viewOf()], tags: [tagOf()] });
});

async function openFilters(keys?: readonly string[]) {
  await renderWithQuery(<ContactsScreen />, contactsClient(keys ? { role: 'sales', keys } : {}));
  await fireEvent.press(await screen.findByRole('button', { name: L.filter }));
}

test('the owner filter: «أنا» first, then the contacts people, for a reader with no team key', async () => {
  await openFilters(['contacts.read']);
  const mine = await screen.findByRole('radio', { name: F.mine });
  expect(await screen.findByRole('radio', { name: COLLEAGUE.name })).toBeTruthy();
  expect(screen.queryByRole('radio', { name: 'أنا نفسي' })).toBeNull();
  await fireEvent.press(mine);
  await fireEvent.press(screen.getByRole('button', { name: F.apply }));
  await waitFor(() => expect(lists().some((r) => r.path.includes(`owner=${ME}`))).toBe(true));
  expect(mockApi.reads().some((r) => r.path.startsWith('/sales/people'))).toBe(false);
});

test('the stage options say whose stage it is', async () => {
  await openFilters();
  const lead = F.stageLead.replace('{stage}', t.enums.leadStatus.new);
  const student = F.stageStudent.replace('{stage}', t.enums.studentStatus.new);
  expect(await screen.findByRole('radio', { name: lead })).toBeTruthy();
  expect(screen.getByRole('radio', { name: student })).toBeTruthy();
});

test('the search runs while typing; clearing it clears the filter', async () => {
  answerContacts(mockApi, { page: pageOf([rowOf()]) });
  const found = pageOf([rowOf({ id: ID(2), name: 'أبو ريان' })]);
  mockApi.answer('GET', `/crm/contacts?view=all&q=${encodeURIComponent('ريان')}&limit=25`, found);
  await renderWithQuery(<ContactsScreen />, contactsClient());
  const box = await screen.findByLabelText(L.search);
  await fireEvent.changeText(box, 'ريان');
  expect(await screen.findByText('أبو ريان')).toBeTruthy();
  expect(screen.queryByText('أم يوسف')).toBeNull();
  await fireEvent.changeText(box, '');
  expect(await screen.findByText('أم يوسف')).toBeTruthy();
});

test('a saved view stops looking picked once its filters change', async () => {
  await renderWithQuery(<ContactsScreen />, contactsClient());
  const saved = await screen.findByRole('tab', { name: 'متابعة' });
  await fireEvent.press(saved);
  await waitFor(() => expect(screen.getByRole('tab', { name: 'متابعة' })).toBeSelected());
  await fireEvent.press(screen.getByRole('button', { name: L.filter }));
  await fireEvent.press(await screen.findByRole('radio', { name: 'إعلان' }));
  await fireEvent.press(screen.getByRole('button', { name: F.apply }));
  await waitFor(() => expect(screen.getByRole('tab', { name: 'متابعة' })).not.toBeSelected());
});
