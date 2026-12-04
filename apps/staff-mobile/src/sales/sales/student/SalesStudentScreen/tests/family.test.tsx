import { formatPhone } from '@ab/core';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { details } from '@/sales/sales/student/fixtures';
import { SalesStudentScreen } from '@/sales/sales/student/SalesStudentScreen/SalesStudentScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'st1' }),
}));
jest.mock('@ab/mobile-kit/lib/clock/device-clock', () => ({ deviceUses24: () => true }));

const f = t.students.family;
const sibling = { id: 'st2', code: 'AB-0184', name: 'مريم أحمد', status: 'paused' as const };
const family = { guardian_name: 'ولي أمر يوسف', contact_is_self: false, siblings: [sibling] };

beforeEach(() => {
  mockApi.reset('read');
  jest.mocked(router.push).mockReset();
  fakeNow(new Date('2026-10-27T10:00:00Z'));
});
afterEach(() => jest.useRealTimers());

test('a student who is their own contact says so; no phone (no chats): the guardian row has no tap', async () => {
  const own = { ...family, guardian_name: null, contact_is_self: true, siblings: [] };
  const student = { ...details().student, guardian_phone: null };
  mockApi.onRead(() => details({ family: own, student }));
  const view = await renderWithQuery(<SalesStudentScreen />);
  expect(await screen.findByText(f.contactIsSelf)).toBeTruthy();
  await fireEvent.press(screen.getByText(f.noGuardianName));
  expect(router.push).not.toHaveBeenCalled();
  await view.unmount();
});

test('a profile name with no letters reads as the role, without the role line', async () => {
  mockApi.onRead(() => details({ family: { ...family, guardian_name: '🌸' } }));
  await renderWithQuery(<SalesStudentScreen />);
  expect(await screen.findByText(f.noGuardianName)).toBeTruthy();
  expect(screen.queryByText('🌸')).toBeNull();
});

test('an old cache without `family`: no «العائلة» block', async () => {
  mockApi.onRead(() => details());
  await renderWithQuery(<SalesStudentScreen />);
  expect(await screen.findByText(t.sales.student.current)).toBeTruthy();
  expect(screen.queryByText(f.title)).toBeNull();
});

test('«العائلة»: the guardian (name, phone) opens the family chat; a sibling opens that student', async () => {
  mockApi.onRead(() => details({ family }));
  const view = await renderWithQuery(<SalesStudentScreen />);
  expect(await screen.findByText(f.title)).toBeTruthy();
  await fireEvent.press(screen.getByText('ولي أمر يوسف'));
  expect(router.push).toHaveBeenLastCalledWith(
    expect.stringContaining(encodeURIComponent('+201001112223')),
  );
  expect(
    screen.getAllByText(formatPhone('+201001112223'), { exact: false }).length,
  ).toBeGreaterThan(0);
  expect(screen.getByText(t.enums.studentStatus.paused)).toBeTruthy();
  await fireEvent.press(screen.getByText('مريم أحمد'));
  expect(router.push).toHaveBeenLastCalledWith('/students/st2');
  expect(screen.queryByText(f.contactIsSelf)).toBeNull();
  await view.unmount();
});
