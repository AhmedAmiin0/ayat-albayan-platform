import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactsScreen } from '@/inbox/leads/crm/contacts';
import { maskedPhone } from '@/inbox/leads/crm/contacts/contact-words';
import {
  answerContacts,
  contactsClient,
  ID,
  pageOf,
  PHONE,
  rowOf,
  tagOf,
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

const B = t.crm.contacts.phone.bulk;
const S = t.crm.contacts.common.skip;
const ROWS = [
  rowOf(),
  rowOf({ id: ID(2), name: 'أبو ريان', type: 'guardian' }),
  rowOf({ id: ID(3), name: null }),
];
const headOf = (done: number, skipped: number) =>
  B.result.replace('{done}', String(done)).replace('{skipped}', String(skipped));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { page: pageOf(ROWS), tags: [tagOf()] });
});

async function tagAll() {
  await renderWithQuery(<ContactsScreen />, contactsClient());
  await screen.findByText('أم يوسف');
  await fireEvent.press(screen.getByTestId('contacts-menu'));
  await fireEvent.press(screen.getByRole('button', { name: t.crm.contacts.phone.menu.select }));
  for (const box of await screen.findAllByTestId('contact-pick')) await fireEvent.press(box);
  await fireEvent.press(screen.getByRole('button', { name: B.addTag }));
  await fireEvent.press(await screen.findByRole('radio', { name: 'إعلان' }));
  await fireEvent.press(screen.getByRole('button', { name: B.apply }));
}

test('the bar keeps one line; the skipped people and why open in a sheet', async () => {
  mockApi.answer('POST', '/crm/contacts/bulk/tag', {
    done: [ID(1)],
    skipped: [
      { id: ID(2), reason: 'already' },
      { id: ID(3), reason: 'not_found' },
    ],
  });
  await tagAll();
  const bar = within(screen.getByTestId('contacts-bulk'));
  expect(await bar.findByText(headOf(1, 2))).toBeTruthy();
  expect(bar.queryByText(`أبو ريان: ${S.already}`)).toBeNull();
  await fireEvent.press(bar.getByRole('button', { name: B.skippedOpen.replace('{n}', '2') }));
  const sheet = within(await screen.findByTestId('contacts-bulk-skipped'));
  expect(sheet.getByText(`أبو ريان: ${S.already}`)).toBeTruthy();
  expect(sheet.getByText(`${maskedPhone(PHONE)}: ${S.not_found}`)).toBeTruthy();
});

test('nothing skipped: the line alone, no sheet to open', async () => {
  mockApi.answer('POST', '/crm/contacts/bulk/tag', { done: [ID(1), ID(2), ID(3)], skipped: [] });
  await tagAll();
  expect(await screen.findByText(headOf(3, 0))).toBeTruthy();
  expect(screen.queryByRole('button', { name: B.skippedOpen.replace('{n}', '0') })).toBeNull();
});
