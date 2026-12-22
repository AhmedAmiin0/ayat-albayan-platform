import { ApiError } from '@ab/client-core';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { focusManager } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ImportScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';
import { importOf } from '@/inbox/leads/crm/contacts/testing/import-fixture';
import {
  IMPORT_PATH as ONE,
  IMPORT_SUMMARY as SUMMARY,
  serveImport,
} from '@/inbox/leads/crm/contacts/testing/import-server';
import { routeParams } from '@/inbox/leads/crm/contacts/testing/route-params';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () =>
  jest.requireActual('@/inbox/leads/crm/contacts/testing/route-params').importRouterMock(),
);

const I = t.crm.contacts.phone.import;
const asset = { uri: 'file:///cache/leads.csv', name: 'leads.csv', size: 12, lastModified: 0 };

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  routeParams().params = {};
  routeParams().focused = null;
  answerContacts(mockApi);
  serveImport(mockApi);
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Name,Phone\n'));
  jest
    .mocked(DocumentPicker.getDocumentAsync)
    .mockResolvedValue({ canceled: false, assets: [asset] });
});

test('a run whose answer was lost shows its run and report with no error beside it', async () => {
  await renderWithQuery(<ImportScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  const map = within(await screen.findByTestId('import-map'));
  await fireEvent.press(map.getByRole('button', { name: I.toReview }));
  const start = await screen.findByRole('button', { name: I.run });
  mockApi.answer('GET', ONE, importOf({ status: 'running', summary: SUMMARY }));
  mockApi.reset('write');
  mockApi.onWrite(async () => {
    throw new ApiError(500, { code: 'internal' });
  });
  await fireEvent.press(start);
  expect(await screen.findByText(I.running)).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
  mockApi.answer('GET', ONE, importOf({ status: 'finished', summary: SUMMARY, totals: SUMMARY }));
  await act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  expect(await screen.findByText(I.finished)).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});
