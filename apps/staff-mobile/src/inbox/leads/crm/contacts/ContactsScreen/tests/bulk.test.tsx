import { counted } from '@ab/core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  ID,
  pageOf,
  rowOf,
  tagOf,
  TAG_ID,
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
const ROWS = [rowOf(), rowOf({ id: ID(2), name: 'أبو ريان', type: 'guardian' })];
const ALL_ACTIONS = [B.addTag, B.removeTag, B.assign, B.list, B.merge];

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { page: pageOf(ROWS), tags: [tagOf()] });
});

async function pickBoth(keys?: readonly string[]) {
  await renderWithQuery(<ContactsScreen />, contactsClient(keys ? { role: 'sales', keys } : {}));
  await screen.findByText('أم يوسف');
  await fireEvent.press(screen.getByTestId('contacts-menu'));
  await fireEvent.press(screen.getByRole('button', { name: t.crm.contacts.phone.menu.select }));
  const boxes = await screen.findAllByTestId('contact-pick');
  for (const box of boxes) await fireEvent.press(box);
}

test('two picked: every action the admin holds, never a broadcast', async () => {
  await pickBoth();
  expect(screen.getByText(counted(B.pickedCount, 2))).toBeTruthy();
  for (const label of ALL_ACTIONS) expect(screen.getByRole('button', { name: label })).toBeTruthy();
  expect(screen.queryByText(/بث/)).toBeNull();
});

test('a missing key hides its action: sales without merge or lists', async () => {
  await pickBoth(['contacts.read', 'contacts.edit', 'inbox.claim']);
  expect(screen.getByRole('button', { name: B.addTag })).toBeTruthy();
  expect(screen.getByRole('button', { name: B.assign })).toBeTruthy();
  expect(screen.queryByRole('button', { name: B.merge })).toBeNull();
  expect(screen.queryByRole('button', { name: B.list })).toBeNull();
});

test('read only: rows can be picked, no action shows', async () => {
  await pickBoth(['contacts.read']);
  for (const label of ALL_ACTIONS) expect(screen.queryByRole('button', { name: label })).toBeNull();
});

test('add a tag: each id sent; the answer’s done and skipped are shown with the reason', async () => {
  mockApi.answer('POST', '/crm/contacts/bulk/tag', {
    done: [ID(1)],
    skipped: [{ id: ID(2), reason: 'already' }],
  });
  await pickBoth();
  await fireEvent.press(screen.getByRole('button', { name: B.addTag }));
  await fireEvent.press(await screen.findByRole('radio', { name: 'إعلان' }));
  await fireEvent.press(screen.getByRole('button', { name: B.apply }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        path: '/crm/contacts/bulk/tag',
        body: { ids: [ID(1), ID(2)], tag_id: TAG_ID },
      }),
    ),
  );
  expect(
    await screen.findByText(B.result.replace('{done}', '1').replace('{skipped}', '1')),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: B.skippedOpen.replace('{n}', '1') }));
  expect(await screen.findByText(`أبو ريان: ${t.crm.contacts.common.skip.already}`)).toBeTruthy();
});

test('merge: the kept one is picked; a refusal says why in words', async () => {
  mockApi.answer('POST', '/crm/contacts/merge', {
    done: [],
    skipped: [{ id: ID(1), reason: 'two_guardians' }],
  });
  await pickBoth();
  await fireEvent.press(screen.getByRole('button', { name: B.merge }));
  expect(await screen.findByText(B.mergeNote)).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: /أبو ريان/ }));
  await fireEvent.press(screen.getByRole('button', { name: B.apply }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        path: '/crm/contacts/merge',
        body: { kept_id: ID(2), merged_id: ID(1) },
      }),
    ),
  );
  const refused = `أم يوسف: ${t.crm.contacts.common.skip.two_guardians}`;
  await fireEvent.press(
    await screen.findByRole('button', { name: B.skippedOpen.replace('{n}', '1') }),
  );
  expect(await screen.findByText(refused)).toBeTruthy();
});
