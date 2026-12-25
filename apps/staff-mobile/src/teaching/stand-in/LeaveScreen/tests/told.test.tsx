import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { LeaveScreen } from '@/teaching/stand-in';
import {
  candidate,
  coverList,
  firstLesson,
  LEAVE_ID,
  SARA,
} from '@/teaching/stand-in/testing/leave.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'f8000000-0000-4000-8000-000000000001' }),
}));

const M = t.hr.phone.lessons;
const C = t.hr.standIn;
const LIST = `/lessons/in-leave/${LEAVE_ID}`;

async function show(...rows: Parameters<typeof coverList>) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  mockApi.answer('GET', LIST, coverList(...rows));
  await renderWithQuery(<LeaveScreen />, client);
  await screen.findByRole('button', { name: M.save });
}

const REGULAR = 'محمود علي';
const familyGets = () => within(screen.getByTestId('family-gets'));

beforeEach(() => {
  mockApi.reset();
  const regular = candidate({ id: SARA, name: REGULAR, gender: 'male', is_regular: true });
  mockApi.onRead(() => ({ server_now: '2027-01-16T08:00:00.000Z', items: [candidate(), regular] }));
});

test('back to its own teacher: the words the family gets then, and who else is told', async () => {
  await show(firstLesson().build());
  expect(screen.getByText(C.told.stand_in)).toBeTruthy();
  await fireEvent.press(await screen.findByRole('radio', { name: new RegExp(REGULAR) }));
  expect(screen.getByText(C.toldGivenBack)).toBeTruthy();
  expect(screen.queryByText(C.told.stand_in)).toBeNull();
  expect(familyGets().getByText(/طالبة 1.*مع محمود علي\./)).toBeTruthy();
  expect(familyGets().queryByText(/هذه المرة فقط/)).toBeNull();
});

test('several students: it says that each family reads its own children only', async () => {
  await show(firstLesson().group(3).build());
  expect(familyGets().getByText(/تقرأ كل أسرة أسماء أبنائها فقط.*طالبة 1/)).toBeTruthy();
  expect(familyGets().queryByText(/طالبة 2/)).toBeNull();
});
