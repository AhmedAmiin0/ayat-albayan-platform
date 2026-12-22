import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { TagsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  contactsRequests,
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
  useLocalSearchParams: jest.fn(() => ({})),
}));

const G = t.crm.contacts.phone.tagsScreen;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { tags: [tagOf()] });
});

test('without tags.manage: nothing, no read', async () => {
  await renderWithQuery(<TagsScreen />, contactsClient({ role: 'sales' }));
  expect(await screen.findByText(t.crm.contacts.phone.off)).toBeTruthy();
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('a tag: its tone named and its count in Arabic number agreement; a new one with a picked tone', async () => {
  await renderWithQuery(<TagsScreen />, contactsClient());
  // The tone picker names the same tones, so the tag's own line is found by its count.
  const line = await screen.findByText(/3 جهات اتصال/);
  expect(line.props.children).toEqual(expect.stringContaining(G.tones.blue));
  await fireEvent.changeText(screen.getByTestId('tag-name'), 'مهتم');
  await fireEvent.press(screen.getByRole('radio', { name: G.tones.pink }));
  await fireEvent.press(screen.getByRole('button', { name: G.create }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'POST',
        path: '/crm/tags',
        body: { name: 'مهتم', color: 3 },
      }),
    ),
  );
});

test('rename and archive', async () => {
  await renderWithQuery(<TagsScreen />, contactsClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: G.editOne.replace('{name}', 'إعلان') }),
  );
  await fireEvent.changeText(screen.getByTestId('tag-name'), 'إعلان إنستغرام');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'PATCH',
        path: `/crm/tags/${TAG_ID}`,
        body: { name: 'إعلان إنستغرام', color: 2 },
      }),
    ),
  );
  await fireEvent.press(
    screen.getByRole('button', { name: G.archiveOne.replace('{name}', 'إعلان') }),
  );
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(expect.objectContaining({ body: { archived: true } })),
  );
});
