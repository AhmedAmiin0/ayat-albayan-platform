import { ApiError, crmContactsKeys } from '@ab/client-core';
import { screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  detailOf,
  ID,
  ME,
  SERVER_NOW,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canDismiss: () => true, push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'c1000000-0000-4000-8000-000000000001' }),
}));

const P = t.crm.contacts.phone.contact;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

const failReads = (error: unknown) => {
  mockApi.reset('read');
  mockApi.onRead(async () => {
    throw error;
  });
};

const cached = (client: ReturnType<typeof contactsClient>) =>
  client.setQueryData(crmContactsKeys.one(ID(1)), detailOf({ name: 'اسم محفوظ' }), {
    updatedAt: 1,
  });

test('a network failure is not «not found»: it offers a retry', async () => {
  failReads(new TypeError('Network request failed'));
  await renderWithQuery(<ContactScreen />, contactsClient());
  expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
  expect(screen.queryByText(t.common.notFound)).toBeNull();
  expect(screen.getByRole('button', { name: t.mobile.retry })).toBeTruthy();
});

test('a 404 replaces a contact drawn from the cache', async () => {
  failReads(new ApiError(404, { code: 'not_found' }));
  const client = contactsClient();
  cached(client);
  await renderWithQuery(<ContactScreen />, client);
  expect(await screen.findByText(t.common.notFound)).toBeTruthy();
  expect(screen.queryByText('اسم محفوظ')).toBeNull();
});

test.each([
  ['the switch is off', { on: false }],
  ['the key is gone', { role: 'sales' as const, keys: [] }],
])('a cached contact is not drawn once %s', async (_why, signed) => {
  answerContacts(mockApi);
  const client = contactsClient(signed);
  cached(client);
  await renderWithQuery(<ContactScreen />, client);
  expect(await screen.findByText(t.crm.contacts.phone.off)).toBeTruthy();
  expect(screen.queryByText('اسم محفوظ')).toBeNull();
});

test('a note shows its author and time and wraps; no notes says so', async () => {
  const body = 'ملاحظة طويلة '.repeat(12);
  const note = { id: ID(8), body, author: { id: ME, name: 'زهراء' }, created_at: SERVER_NOW };
  answerContacts(mockApi, { detail: detailOf({ notes: [note] }) });
  await renderWithQuery(<ContactScreen />, contactsClient({ inbox: true }));
  const notes = within(await screen.findByTestId('contact-notes'));
  expect(notes.getByText(/^زهراء · /)).toBeTruthy();
  expect(notes.getByText(body)).not.toHaveProp('numberOfLines');
});

test('an empty list of notes says so', async () => {
  answerContacts(mockApi, { detail: detailOf({ notes: [] }) });
  await renderWithQuery(<ContactScreen />, contactsClient({ inbox: true }));
  expect(await screen.findByText(P.noNotes)).toBeTruthy();
});
