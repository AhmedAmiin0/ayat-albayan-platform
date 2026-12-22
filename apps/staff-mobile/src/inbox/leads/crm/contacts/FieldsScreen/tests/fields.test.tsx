import { fireEvent, screen, waitFor } from '@testing-library/react-native';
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

test('a field is renamed (its kind fixed) and archived', async () => {
  await renderWithQuery(<FieldsScreen />, contactsClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: F.editOne.replace('{name}', 'اسم الطالب') }),
  );
  expect(screen.queryByRole('radio', { name: t.crm.contacts.common.fieldKinds.choice })).toBeNull();
  await fireEvent.changeText(screen.getByTestId('field-name'), 'اسم الابن');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'PATCH',
        path: `/crm/fields/${FIELD_ID}`,
        body: { name: 'اسم الابن', choices: [] },
      }),
    ),
  );
  await fireEvent.press(
    screen.getByRole('button', { name: F.archiveOne.replace('{name}', 'اسم الطالب') }),
  );
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(expect.objectContaining({ body: { archived: true } })),
  );
});
