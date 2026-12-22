import { ApiError } from '@ab/client-core';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { FieldsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  contactsRequests,
  fieldOf,
  FIELD_ID,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canDismiss: () => true, push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));

const F = t.crm.contacts.phone.fieldsScreen;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { fields: [fieldOf()] });
});

test('without fields.manage: nothing, no read', async () => {
  await renderWithQuery(<FieldsScreen />, contactsClient({ role: 'sales' }));
  expect(await screen.findByText(t.crm.contacts.phone.off)).toBeTruthy();
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('a choice field is made with its choices', async () => {
  await renderWithQuery(<FieldsScreen />, contactsClient());
  await fireEvent.changeText(await screen.findByTestId('field-name'), 'الدولة');
  await fireEvent.press(
    screen.getByRole('radio', { name: t.crm.contacts.common.fieldKinds.choice }),
  );
  for (const c of ['السعودية', 'مصر', 'مصر']) {
    await fireEvent.changeText(screen.getByTestId('field-choice'), c);
    await fireEvent.press(screen.getByRole('button', { name: F.addChoice }));
  }
  await fireEvent.press(screen.getByRole('button', { name: F.create }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'POST',
        path: '/crm/fields',
        body: { name: 'الدولة', kind: 'choice', choices: ['السعودية', 'مصر'] },
      }),
    ),
  );
});

test('a field is renamed in a sheet (its kind fixed): no choices sent for a text field', async () => {
  await renderWithQuery(<FieldsScreen />, contactsClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: F.editOne.replace('{name}', 'اسم الطالب') }),
  );
  const sheet = within(await screen.findByTestId('field-sheet'));
  expect(sheet.queryByRole('radio', { name: t.crm.contacts.common.fieldKinds.choice })).toBeNull();
  await fireEvent.changeText(sheet.getByTestId('field-name'), 'اسم الابن');
  await fireEvent.press(sheet.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'PATCH',
        path: `/crm/fields/${FIELD_ID}`,
        body: { name: 'اسم الابن' },
      }),
    ),
  );
});

test('a saved choice cannot be removed; a new one can; a typed one is saved too', async () => {
  const country = fieldOf({ kind: 'choice', name: 'الدولة', choices: ['مصر'] });
  answerContacts(mockApi, { fields: [country] });
  await renderWithQuery(<FieldsScreen />, contactsClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: F.editOne.replace('{name}', 'الدولة') }),
  );
  const sheet = within(await screen.findByTestId('field-sheet'));
  expect(sheet.getByText(F.savedChoices)).toBeTruthy();
  expect(sheet.queryByRole('button', { name: F.removeChoice.replace('{name}', 'مصر') })).toBeNull();
  await fireEvent.changeText(sheet.getByTestId('field-choice'), 'قطر');
  await fireEvent.press(sheet.getByRole('button', { name: F.addChoice }));
  await fireEvent.press(
    sheet.getByRole('button', { name: F.removeChoice.replace('{name}', 'قطر') }),
  );
  await fireEvent.changeText(sheet.getByTestId('field-choice'), 'عُمان');
  await fireEvent.press(sheet.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ body: { name: 'الدولة', choices: ['مصر', 'عُمان'] } }),
    ),
  );
});

test('archiving keeps the new field being typed', async () => {
  await renderWithQuery(<FieldsScreen />, contactsClient());
  await fireEvent.changeText(await screen.findByTestId('field-name'), 'حقل يُكتب');
  await fireEvent.press(
    screen.getByRole('button', { name: F.archiveOne.replace('{name}', 'اسم الطالب') }),
  );
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(expect.objectContaining({ body: { archived: true } })),
  );
  expect(screen.getByTestId('field-name')).toHaveProp('value', 'حقل يُكتب');
});

test('a text field is made with no choices; a refused name says why', async () => {
  mockApi.onWrite(async () => {
    throw new ApiError(409, { code: 'field_name_taken' });
  });
  await renderWithQuery(<FieldsScreen />, contactsClient());
  await fireEvent.changeText(await screen.findByTestId('field-name'), 'اسم الطالب');
  await fireEvent.press(screen.getByRole('button', { name: F.create }));
  expect(await screen.findByText(t.crm.contacts.common.errors.field_name_taken)).toBeTruthy();
  expect(mockApi.writes()[0]?.body).toEqual({ name: 'اسم الطالب', kind: 'text', choices: [] });
});

test('a failed read offers a retry; none says so', async () => {
  answerContacts(mockApi, { fields: [] });
  const { unmount } = await renderWithQuery(<FieldsScreen />, contactsClient());
  expect(await screen.findByText(t.crm.contacts.phone.fields.none)).toBeTruthy();
  await unmount();
  mockApi.reset('read');
  mockApi.onRead(async () => {
    throw new TypeError('Network request failed');
  });
  await renderWithQuery(<FieldsScreen />, contactsClient());
  expect(await screen.findByText(F.loadFailed)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobile.retry })).toBeTruthy();
});
