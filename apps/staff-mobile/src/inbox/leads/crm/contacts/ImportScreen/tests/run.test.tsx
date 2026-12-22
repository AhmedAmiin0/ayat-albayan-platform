import { ApiError } from '@ab/client-core';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { focusManager } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ImportScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  COLLEAGUE,
  contactsClient,
  ME,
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
const ONE = `/crm/contact-imports/${IMPORT_ID}`;
const SUMMARY = {
  rows: 3,
  created: 1,
  existing: 1,
  skipped: 0,
  invalid: 1,
  repeated: 0,
  no_phone: 1,
};
const asset = { uri: 'file:///cache/leads.csv', name: 'leads.csv', size: 12, lastModified: 0 };

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi);
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Name,Phone\n'));
  jest
    .mocked(DocumentPicker.getDocumentAsync)
    .mockResolvedValue({ canceled: false, assets: [asset] });
  mockApi.answer('POST', '/crm/contact-imports', importOf());
  mockApi.answer('PUT', ONE, importOf({ status: 'previewed', summary: SUMMARY }));
  mockApi.answer('POST', `${ONE}/run`, importOf({ status: 'running', summary: SUMMARY }));
});

async function toMap() {
  await renderWithQuery(<ImportScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  return within(await screen.findByTestId('import-map'));
}

test('owner: «أنا» first, then the contacts people; a typed tag goes by name', async () => {
  const map = await toMap();
  await fireEvent.press(await map.findByRole('radio', { name: COLLEAGUE.name }));
  await fireEvent.press(map.getByRole('radio', { name: t.crm.contacts.phone.filters.mine }));
  await fireEvent.changeText(map.getByLabelText(I.newTag), 'معرض الكتاب');
  await fireEvent.press(map.getByRole('button', { name: I.toReview }));
  await waitFor(() =>
    expect(mockApi.writes()[1]?.body).toMatchObject({
      tag_id: null,
      tag_name: 'معرض الكتاب',
      owner: { kind: 'profile', profile_id: ME },
    }),
  );
  expect(mockApi.reads().some((r) => r.path.startsWith('/sales/people'))).toBe(false);
});

test('the review names the rows with no number and what the rule does', async () => {
  const map = await toMap();
  await fireEvent.press(map.getByRole('button', { name: I.toReview }));
  const review = within(await screen.findByTestId('import-review'));
  expect(review.getByText(I.summary.no_phone)).toBeTruthy();
  expect(review.getByText(I.existingBy.fill)).toBeTruthy();
});

test('an import already started goes to its run', async () => {
  mockApi.answer('GET', ONE, importOf({ status: 'running', summary: SUMMARY }));
  const map = await toMap();
  mockApi.reset('write');
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'import_started' });
  });
  await fireEvent.press(map.getByRole('button', { name: I.toReview }));
  expect(await screen.findByText(I.running)).toBeTruthy();
  expect(screen.queryByText(t.crm.contacts.common.errors.failed)).toBeNull();
});

test('a failed run: its report with the invalid rows, and «أكمل الاستيراد» runs again', async () => {
  const failed = importOf({ status: 'failed', summary: SUMMARY, totals: SUMMARY });
  mockApi.answer('GET', ONE, failed);
  const map = await toMap();
  await fireEvent.press(map.getByRole('button', { name: I.toReview }));
  await fireEvent.press(await screen.findByRole('button', { name: I.run }));
  const run = within(await screen.findByTestId('import-run'));
  expect(await run.findByText(I.failed)).toBeTruthy();
  expect(run.getByRole('button', { name: I.shareInvalid.replace('{n}', '1') })).toBeTruthy();
  await fireEvent.press(run.getByRole('button', { name: I.resume }));
  await waitFor(() =>
    expect(mockApi.writes().filter((w) => w.path === `${ONE}/run`)).toHaveLength(2),
  );
});

test('the run is read again when the app comes back', async () => {
  mockApi.answer('GET', ONE, importOf({ status: 'running', summary: SUMMARY }));
  const map = await toMap();
  await fireEvent.press(map.getByRole('button', { name: I.toReview }));
  await fireEvent.press(await screen.findByRole('button', { name: I.run }));
  await screen.findByText(I.running);
  const reads = () => mockApi.reads().filter((r) => r.path === ONE).length;
  await waitFor(() => expect(reads()).toBeGreaterThan(0));
  const before = reads();
  mockApi.answer('GET', ONE, importOf({ status: 'finished', summary: SUMMARY, totals: SUMMARY }));
  await act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  expect(await screen.findByText(I.finished)).toBeTruthy();
  expect(reads()).toBeGreaterThan(before);
});
