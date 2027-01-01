import { ApiError } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ImportScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () =>
  jest.requireActual('@/inbox/leads/crm/contacts/testing/route-params').importRouterMock(),
);

const I = t.crm.contacts.phone.import;
const C = t.crm.contacts.common.errors;
const CSV = 'Name,Phone\n';
const pick = jest.mocked(DocumentPicker.getDocumentAsync);

function picked(name: string, size: number | undefined) {
  const asset = { uri: 'file:///cache/x', name, size, lastModified: 0 };
  pick.mockResolvedValueOnce({ canceled: false, assets: [asset] });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi);
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(CSV));
});

async function pickOnce() {
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
}

test.each([
  ['leads.xlsx', 10, C.not_csv],
  ['leads.csv', 0, C.empty_file],
])('%s of %d bytes is refused before it is sent', async (name, size, text) => {
  picked(name, size);
  await renderWithQuery(<ImportScreen />, contactsClient());
  await pickOnce();
  expect(await screen.findByText(text)).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
});

test('a file that cannot be read says so; picking again clears it', async () => {
  jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('gone'));
  picked('leads.csv', undefined);
  await renderWithQuery(<ImportScreen />, contactsClient());
  await pickOnce();
  expect(await screen.findByText(t.crm.contacts.common.errors.unreadable)).toBeTruthy();
  pick.mockResolvedValueOnce({ canceled: true, assets: null });
  await pickOnce();
  await waitFor(() =>
    expect(screen.queryByText(t.crm.contacts.common.errors.unreadable)).toBeNull(),
  );
});

test('a picked copy that is gone says so: the phone’s 404 text is never sent as the CSV', async () => {
  const gone = new Response('File not found', { status: 404 });
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(gone);
  picked('leads.csv', CSV.length);
  await renderWithQuery(<ImportScreen />, contactsClient());
  await pickOnce();
  expect(await screen.findByText(C.unreadable)).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
});

test('a size the picker does not know is the bytes’ own, and the file goes', async () => {
  mockApi.answer('POST', '/crm/contact-imports', { code: 'x' });
  picked('leads.csv', undefined);
  await renderWithQuery(<ImportScreen />, contactsClient());
  await pickOnce();
  await waitFor(() => expect(mockApi.writes()[0]?.path).toBe('/crm/contact-imports'));
});

test('the server’s refusal of the file reads in words', async () => {
  mockApi.onWrite(async () => {
    throw new ApiError(400, { code: 'too_many_columns' });
  });
  picked('leads.csv', CSV.length);
  await renderWithQuery(<ImportScreen />, contactsClient());
  await pickOnce();
  expect(await screen.findByText(t.crm.contacts.common.errors.too_many_columns)).toBeTruthy();
});
