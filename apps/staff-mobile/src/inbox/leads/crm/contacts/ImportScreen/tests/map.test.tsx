import type { CrmImportTarget } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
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
import { serveImport } from '@/inbox/leads/crm/contacts/testing/import-server';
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
const TWO = t.crm.contacts.common.twoPhoneColumns;
const CSV = 'Name,Phone,Phone 2\nأم يوسف,0500000101,0500000102\n';
const pick = jest.mocked(DocumentPicker.getDocumentAsync);

async function mapWith(guesses: CrmImportTarget[]) {
  serveImport(mockApi, {
    upload: importOf({ columns: ['Name', 'Phone', 'Phone 2'], samples: ['أ', '1', '2'], guesses }),
  });
  const asset = { uri: 'file:///cache/leads.csv', name: 'leads.csv', size: CSV.length };
  pick.mockResolvedValueOnce({ canceled: false, assets: [{ ...asset, lastModified: 0 }] });
  await renderWithQuery(<ImportScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: I.pick }));
  await screen.findByTestId('import-map');
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  routeParams().params = {};
  answerContacts(mockApi);
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(CSV));
});

test('two columns on the number: one line says only the first number of a row is kept', async () => {
  await mapWith([{ kind: 'name' }, { kind: 'phone' }, { kind: 'phone' }]);
  expect(screen.getAllByText(TWO)).toHaveLength(1);
});

test('one column on the number: no such line', async () => {
  await mapWith([{ kind: 'name' }, { kind: 'phone' }, { kind: 'ignore' }]);
  expect(screen.queryByText(TWO)).toBeNull();
});

test('a new tag takes at most 60 characters, as the server keeps', async () => {
  await mapWith([{ kind: 'name' }, { kind: 'phone' }, { kind: 'ignore' }]);
  expect(screen.getByLabelText(I.newTag)).toHaveProp('maxLength', 60);
});
