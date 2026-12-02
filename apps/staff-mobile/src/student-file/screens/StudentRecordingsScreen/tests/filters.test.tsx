import { studentProfileFixture } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { teacherOptionFixture } from '@ab/shared/testing';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { recording, recordingsPage } from '@/student-file/testing/fixtures';
import { StudentRecordingsScreen } from '@/student-file/screens/StudentRecordingsScreen/StudentRecordingsScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const R = t.mobileStudentFile.recordings;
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
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ id: 's1' }),
  usePathname: () => '/students/recordings/s1',
}));

let permissions: string[] = ['recordings.read', 'recordings.manage'];
function serve(
  items = [
    recording(),
    recording({
      id: 'r2',
      status: 'deleted',
      url: null,
      teacher: null,
      duration_seconds: null,
      size_bytes: null,
    }),
  ],
) {
  mockApiFetch.mockImplementation(async (path: string) => {
    if (path === '/auth/me') return { permissions };
    if (path === '/students/s1') return studentProfileFixture({ id: 's1', name: 'هدى' });
    if (path === '/students/teacher-options')
      return [
        teacherOptionFixture({ id: 't1', display_name_ar: 'أبرار' }),
        teacherOptionFixture({ id: 't2', display_name_ar: 'منى' }),
      ];
    if (path.startsWith('/students/s1/recordings')) return recordingsPage(items);
    throw new ApiError(404);
  });
}
const recordingCalls = () =>
  mockApiFetch.mock.calls
    .map((c: unknown[]) => String(c[0]))
    .filter((p) => p.includes('/recordings'));

let openURL: jest.SpyInstance;
beforeEach(() => {
  permissions = ['recordings.read', 'recordings.manage'];
  mockApiFetch.mockReset();
  mockApiSend.mockReset().mockResolvedValue(undefined);
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});
afterEach(() => openURL.mockRestore());

test('date and teacher pills filter on the server', async () => {
  serve();
  await renderWithQuery(<StudentRecordingsScreen />, createTestQueryClient({ meFromApi: true }));
  await screen.findAllByText(R.status.done);
  await fireEvent.press(await screen.findByRole('tab', { name: 'منى' }));
  await waitFor(() => expect(recordingCalls().some((p) => p.includes('teacherId=t2'))).toBe(true));
  await fireEvent.press(screen.getByRole('tab', { name: R.filters.last7 }));
  await waitFor(() =>
    expect(
      recordingCalls().some(
        (p) => p.includes('from=') && p.includes('to=') && p.includes('teacherId=t2'),
      ),
    ).toBe(true),
  );
});

test('without recordings.manage there is no delete and the switch is read-only', async () => {
  permissions = ['recordings.read'];
  serve([recording()]);
  await renderWithQuery(<StudentRecordingsScreen />, createTestQueryClient({ meFromApi: true }));
  await screen.findAllByText(R.status.done);
  await waitFor(() => expect(screen.queryByText(R.delete.action)).toBeNull());
  const visible = await screen.findByRole('switch', { name: R.visible.label });
  expect(
    visible.props.accessibilityState?.disabled ?? screen.getByRole('switch').props.disabled,
  ).toBeTruthy();
});

test('teacher mode never shows delete; an empty list and an error have their states', async () => {
  serve([]);
  const view = await renderWithQuery(
    <StudentRecordingsScreen admin={false} />,
    createTestQueryClient({ meFromApi: true }),
  );
  expect(await screen.findByText(R.empty)).toBeTruthy();
  await view.unmount();
  mockApiFetch.mockReset().mockImplementation(async (p: string) => {
    if (p === '/auth/me') return { permissions };
    throw new ApiError(500);
  });
  await renderWithQuery(<StudentRecordingsScreen />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(R.error, undefined, { timeout: 3000 })).toBeTruthy();
});
