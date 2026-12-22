import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { TagsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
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
  useLocalSearchParams: jest.fn(() => ({})),
}));

const G = t.crm.contacts.phone.tagsScreen;
const LONG = 'وسم'.repeat(20);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { tags: [tagOf({ name: LONG })] });
});

test('a 60-character tag: its name drawn once, its tone named on the chip, both buttons kept', async () => {
  await renderWithQuery(<TagsScreen />, contactsClient());
  expect(await screen.findAllByText(LONG)).toHaveLength(1);
  expect(screen.getAllByText(G.tones.blue)).toHaveLength(2);
  expect(screen.getByRole('button', { name: G.editOne.replace('{name}', LONG) })).toBeTruthy();
  expect(screen.getByRole('button', { name: G.archiveOne.replace('{name}', LONG) })).toBeTruthy();
});
