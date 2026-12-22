import { refreshCrmInbox } from '@ab/client-core';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Share } from 'react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ImportScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  contactsRequests,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';
import { importOf, IMPORT_ID } from '@/inbox/leads/crm/contacts/testing/import-fixture';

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

const I = t.crm.contacts.phone.import;
const CSV = 'Name,Phone\nأم يوسف,0500000101\n';
const ONE = `/crm/contact-imports/${IMPORT_ID}`;
const SUMMARY = {
  rows: 2,
  created: 1,
  existing: 0,
  skipped: 0,
  invalid: 1,
  repeated: 0,
  no_phone: 0,
};
const pick = jest.mocked(DocumentPicker.getDocumentAsync);

function picked(size: number) {
  const asset = { uri: 'file:///cache/leads.csv', name: 'leads.csv', size, lastModified: 0 };
  pick.mockResolvedValueOnce({ canceled: false, assets: [asset] });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi);
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(CSV));
  mockApi.answer('POST', '/crm/contact-imports', importOf());
  mockApi.answer('PUT', ONE, importOf({ status: 'previewed', summary: SUMMARY }));
  mockApi.answer('POST', `${ONE}/run`, importOf({ status: 'running', summary: SUMMARY }));
  mockApi.answer('GET', ONE, importOf({ status: 'running', summary: SUMMARY }));
});

test('without contacts.import: nothing of the wizard, no upload', async () => {
  await renderWithQuery(<ImportScreen />, contactsClient({ role: 'sales' }));
  expect(await screen.findByText(t.crm.contacts.phone.off)).toBeTruthy();
  expect(screen.queryByRole('button', { name: I.pick })).toBeNull();
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('pick → map → review → run; the report lands with contact.import_finished', async () => {
  const client = contactsClient();
  picked(CSV.length);
  await renderWithQuery(<ImportScreen />, client);
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  expect(await screen.findByTestId('import-map')).toBeTruthy();
  const upload = mockApi.writes()[0];
  expect(upload?.path).toBe('/crm/contact-imports');
  expect(upload?.body).toEqual({
    file_name: 'leads.csv',
    data_base64: 'TmFtZSxQaG9uZQrYo9mFINmK2YjYs9mBLDA1MDAwMDAxMDEK',
  });
  expect(screen.getByText('Name')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: I.toReview }));
  expect(await screen.findByTestId('import-review')).toBeTruthy();
  expect(mockApi.writes()[1]?.body).toEqual({
    mapping: [{ kind: 'name' }, { kind: 'phone' }],
    rule: 'fill',
    country: 'SA',
    tag_id: null,
    tag_name: null,
    owner: { kind: 'none' },
  });
  expect(screen.getByRole('button', { name: I.shareInvalid.replace('{n}', '1') })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: I.run }));
  expect(await screen.findByText(I.running)).toBeTruthy();
  const totals = { ...SUMMARY, created: 1 };
  mockApi.answer('GET', ONE, importOf({ status: 'finished', summary: SUMMARY, totals }));
  await act(() =>
    refreshCrmInbox(client, {
      kind: 'contact.import_finished',
      payload: { import_id: IMPORT_ID },
    }),
  );
  expect(await screen.findByText(I.finished)).toBeTruthy();
  expect(screen.getByText(I.summary.created)).toBeTruthy();
});

test('the invalid rows are shared as the server’s CSV text', async () => {
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
  mockApi.answer('GET', `${ONE}/invalid.csv`, 'Phone\n9.66551E+11\n');
  picked(CSV.length);
  await renderWithQuery(<ImportScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  await fireEvent.press(await screen.findByRole('button', { name: I.toReview }));
  await fireEvent.press(
    await screen.findByRole('button', { name: I.shareInvalid.replace('{n}', '1') }),
  );
  await waitFor(() =>
    expect(share).toHaveBeenCalledWith({ title: I.invalidFile, message: 'Phone\n9.66551E+11\n' }),
  );
});

test('a file over 5 MB is refused before it is read or sent', async () => {
  picked(6 * 1024 * 1024);
  await renderWithQuery(<ImportScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  expect(await screen.findByText(t.crm.contacts.common.errors.file_too_large)).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('a cancelled pick sends nothing', async () => {
  await renderWithQuery(<ImportScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  await waitFor(() => expect(pick).toHaveBeenCalled());
  expect(mockApi.writes()).toEqual([]);
});

test('back from the mapping returns to picking another file', async () => {
  picked(CSV.length);
  await renderWithQuery(<ImportScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  const map = await screen.findByTestId('import-map');
  await fireEvent.press(within(map).getByRole('button', { name: t.common.back }));
  expect(screen.queryByTestId('import-map')).toBeNull();
  expect(screen.getByRole('button', { name: I.pick })).toBeTruthy();
});
