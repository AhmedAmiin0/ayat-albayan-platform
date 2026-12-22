import { ApiError } from '@ab/client-core';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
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

const V = t.crm.contacts.phone.views;
const TAKEN = t.crm.contacts.common.errors.view_name_taken;
const VIEW = viewOf();

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { views: [VIEW] });
  mockApi.answer('PATCH', `/crm/contact-views/${VIEW.id}`, VIEW);
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'view_name_taken' });
  });
});

async function saveTaken() {
  await renderWithQuery(<ContactsScreen />, contactsClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: t.crm.contacts.phone.list.saveView }),
  );
  const sheet = within(await screen.findByTestId('contacts-views'));
  await fireEvent.changeText(sheet.getByTestId('view-name'), 'متابعة');
  await fireEvent.press(sheet.getByRole('button', { name: V.save }));
  expect(await sheet.findByText(TAKEN)).toBeTruthy();
  return sheet;
}

test('a later write that lands clears the earlier refusal', async () => {
  const sheet = await saveTaken();
  await fireEvent.press(
    sheet.getByRole('button', { name: V.renameOne.replace('{name}', 'متابعة') }),
  );
  await fireEvent.changeText(sheet.getByTestId('view-name'), 'متابعة يومية');
  await fireEvent.press(sheet.getByRole('button', { name: V.rename }));
  await waitFor(() => expect(mockApi.writes().some((w) => w.method === 'PATCH')).toBe(true));
  await waitFor(() => expect(sheet.queryByText(TAKEN)).toBeNull());
});

test('the sheet opens again without the old refusal', async () => {
  await saveTaken();
  await fireEvent(screen.getByTestId('contacts-views'), 'dismiss');
  expect(screen.queryByTestId('contacts-views')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.crm.contacts.phone.list.saveView }));
  const sheet = within(await screen.findByTestId('contacts-views'));
  expect(sheet.queryByText(TAKEN)).toBeNull();
});
