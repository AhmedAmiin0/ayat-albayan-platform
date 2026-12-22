import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ImportScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';
import { importOf, IMPORT_ID } from '@/inbox/leads/crm/contacts/testing/import-fixture';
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
const failed = importOf({ status: 'failed', summary: SUMMARY, totals: SUMMARY, rule: 'skip' });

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

test('the uploaded import’s id goes into the route; back to picking takes it out', async () => {
  await renderWithQuery(<ImportScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  const map = within(await screen.findByTestId('import-map'));
  expect(routeParams().params).toEqual({ id: IMPORT_ID });
  await fireEvent.press(map.getByRole('button', { name: t.common.back }));
  expect(await screen.findByRole('button', { name: I.pick })).toBeTruthy();
  expect(routeParams().params.id).toBeUndefined();
});

test('an upload answering while another route has the focus writes only the import screen', async () => {
  await renderWithQuery(<ImportScreen />, contactsClient());
  routeParams().focused = { id: 'c1000000-0000-4000-8000-000000000001' };
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  expect(await screen.findByTestId('import-map')).toBeTruthy();
  expect(routeParams().focused).toEqual({ id: 'c1000000-0000-4000-8000-000000000001' });
  expect(routeParams().params).toEqual({ id: IMPORT_ID });
});

test('coming back to a failed import: its report, its rule and «أكمل الاستيراد»', async () => {
  routeParams().params = { id: IMPORT_ID };
  mockApi.answer('GET', ONE, failed);
  await renderWithQuery(<ImportScreen />, contactsClient());
  const run = within(await screen.findByTestId('import-run'));
  expect(run.getByText(I.failed)).toBeTruthy();
  expect(run.getByText(I.existingDone.skip)).toBeTruthy();
  await fireEvent.press(run.getByRole('button', { name: I.resume }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ method: 'POST', path: `${ONE}/run` }),
    ),
  );
});

test('coming back to an import not yet run: its mapping', async () => {
  routeParams().params = { id: IMPORT_ID };
  await renderWithQuery(<ImportScreen />, contactsClient());
  expect(await screen.findByTestId('import-map')).toBeTruthy();
  expect(screen.getByText('Name')).toBeTruthy();
});

test('an id that is no import id is ignored: the pick step, nothing read', async () => {
  routeParams().params = { id: '../../admin' };
  await renderWithQuery(<ImportScreen />, contactsClient());
  expect(await screen.findByRole('button', { name: I.pick })).toBeTruthy();
  expect(mockApi.reads().some((r) => r.path.startsWith('/crm/contact-imports'))).toBe(false);
});
