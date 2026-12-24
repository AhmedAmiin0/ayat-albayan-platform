import { counted } from '@ab/core';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  ID,
  pageOf,
  rowOf,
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
const FIRST = rowOf();
const OTHER = rowOf({ id: ID(2), name: 'أبو ريان' });

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { page: pageOf([FIRST]) });
  mockApi.answer('GET', `/crm/contacts?view=all&q=${encodeURIComponent('ريان')}&limit=25`, {
    ...pageOf([OTHER]),
  });
});

async function selecting() {
  await renderWithQuery(<ContactsScreen />, contactsClient());
  await screen.findByText('أم يوسف');
  await fireEvent.press(screen.getByTestId('contacts-menu'));
  await fireEvent.press(screen.getByRole('button', { name: t.crm.contacts.phone.menu.select }));
}

test('a pick survives a search, so two people found apart can be merged', async () => {
  await selecting();
  await fireEvent.press(await screen.findByTestId('contact-pick'));
  await fireEvent.changeText(screen.getByLabelText(t.crm.contacts.phone.list.search), 'ريان');
  await screen.findByText('أبو ريان');
  await fireEvent.press(screen.getByTestId('contact-pick'));
  expect(screen.getByText(counted(B.pickedCount, 2))).toBeTruthy();
  expect(screen.getByRole('button', { name: B.merge })).toBeTruthy();
});

test('select shown adds the rows on screen, then removes only those; clear empties', async () => {
  await selecting();
  await fireEvent.press(screen.getByRole('button', { name: B.selectShown }));
  expect(screen.getByText(counted(B.pickedCount, 1))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: B.unselectShown }));
  expect(screen.getByText(counted(B.pickedCount, 0))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: B.selectShown }));
  await fireEvent.press(screen.getByRole('button', { name: B.clear }));
  expect(screen.getByText(counted(B.pickedCount, 0))).toBeTruthy();
});
