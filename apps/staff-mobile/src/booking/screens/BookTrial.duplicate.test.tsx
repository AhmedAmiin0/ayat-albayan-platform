import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { BookTrialScreen } from './BookTrialScreen';
import { booked, SUN_17 } from '@/booking/testing/fixtures';
import { fakeBookingApi, seededClient, walkToConfirm } from '@/booking/testing/test-utils';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ leadId: 'a1' }),
}));

const duplicate = new ApiError(409, {
  code: 'duplicate_student',
  message: 'duplicate_student',
  guardian_id: 'g1',
  candidates: [{ id: 's9', code: 'AB-0100', name: 'يوسف', status: 'active' }],
});
type Body = Record<string, unknown>;
const sent = (n: number) => mockApiSend.mock.calls[n]?.[2] as Body;

beforeEach(() => {
  jest.clearAllMocks();
  mockApiFetch.mockImplementation(fakeBookingApi().fetch);
  mockApiSend.mockRejectedValueOnce(duplicate).mockResolvedValueOnce(booked(SUN_17));
});

async function hitDuplicate() {
  await renderWithQuery(<BookTrialScreen />, seededClient());
  await walkToConfirm();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.submit }));
  expect(await screen.findByText(t.students.duplicateTitle)).toBeTruthy();
  expect(screen.getByText(t.booking.duplicateNote)).toBeTruthy();
  expect(screen.getByText('AB-0100', { exact: false })).toBeTruthy();
}

test('«احجز لهذا الطالب»: books the child on file by id, the lead still converts, same request id', async () => {
  await hitDuplicate();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.bookExisting }));
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(sent(1)).toMatchObject({ studentIds: ['s9'], leadId: 'a1', package: 'trial' });
  expect(sent(1)).not.toHaveProperty('newStudent');
  expect(sent(1)['clientRequestId']).toBe(sent(0)['clientRequestId']);
});

test('«لا، هذا طالب جديد»: the same new student, forced', async () => {
  await hitDuplicate();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.newAnyway }));
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(sent(1)).toMatchObject({ force: true, newStudent: { name: 'يوسف' }, leadId: 'a1' });
  expect(sent(0)).not.toHaveProperty('force');
});

test('the child on file is a girl refused a man: the teachers are asked for by her file', async () => {
  mockApiSend.mockReset();
  mockApiSend
    .mockRejectedValueOnce(duplicate)
    .mockRejectedValueOnce(new ApiError(409, { code: 'gender_rule', message: 'gender_rule' }));
  await hitDuplicate();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.bookExisting }));
  expect(await screen.findByText(t.genderRule.refused)).toBeTruthy();
  const back = () => fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  await back();
  await back();
  expect(await screen.findByText(t.booking.pickTeacher)).toBeTruthy();
  const asked = mockApiFetch.mock.calls.map(([path]) => path);
  expect(asked).toContain('/booking/teachers?program=quran&studentId=s9');
});
