import { studentProfileFixture } from '@ab/shared/testing';
import { teacherOptionFixture } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { recording, recordingsPage } from '@/student-file/testing/fixtures';
import { StudentRecordingsScreen } from '@/student-file/screens/StudentRecordingsScreen/StudentRecordingsScreen';
import { mockCall } from '@ab/testing/mock-call';

const R = t.mobileStudentFile.recordings;
const mockApi = mockCall();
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
  mockApi.onRead(async ({ path }) => {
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
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map((c: unknown[]) => String(c[0]))
    .filter((p) => p.includes('/recordings'));

let openURL: jest.SpyInstance;
beforeEach(() => {
  permissions = ['recordings.read', 'recordings.manage'];
  mockApi.reset('read');
  mockApi.reset('write');
  mockApi.onWrite(() => undefined);
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});
afterEach(() => openURL.mockRestore());

test('a failed link load says so instead of opening the old signed link', async () => {
  serve();
  await renderWithQuery(<StudentRecordingsScreen />);
  await screen.findAllByText(R.status.done);
  mockApi.reset('read');
  mockApi.onRead(() => Promise.reject(new ApiError(500)));
  await fireEvent.press(await screen.findByText(R.play));
  expect(await screen.findByText(R.playFailed)).toBeTruthy();
  expect(openURL).not.toHaveBeenCalled();
});

test('no delete on a row the viewer cannot manage', async () => {
  serve([recording({ can_manage: false })]);
  await renderWithQuery(<StudentRecordingsScreen />);
  await screen.findByText(R.play);
  expect(screen.queryByText(R.delete.action)).toBeNull();
});

test('a teacher can clear the teacher filter after picking one', async () => {
  mockApi.onRead(async ({ path }) => {
    if (path === '/auth/me') return { permissions };
    if (path === '/teachers/me')
      return { tz: 'Africa/Cairo', students: [{ id: 's1', name: 'هدى' }] };
    const t2 = recording({
      id: 'r2',
      teacher: { id: 't2', display_name_ar: 'منى', display_name_en: null },
    });
    if (path.includes('teacherId=t2')) return recordingsPage([t2]);
    if (path.startsWith('/students/s1/recordings')) return recordingsPage([recording(), t2]);
    throw new ApiError(404);
  });
  await renderWithQuery(<StudentRecordingsScreen admin={false} />);
  await fireEvent.press(await screen.findByRole('tab', { name: 'منى' }));
  await waitFor(() => expect(recordingCalls().some((p) => p.includes('teacherId=t2'))).toBe(true));
  await fireEvent.press(await screen.findByRole('tab', { name: R.filters.teacherAll }));
  await waitFor(() => expect(screen.getByRole('tab', { name: 'أبرار' })).toBeTruthy());
});

test('a play that cannot get a link says so', async () => {
  serve();
  await renderWithQuery(<StudentRecordingsScreen />);
  await screen.findAllByText(R.status.done);
  serve([recording({ url: null })]);
  await fireEvent.press(await screen.findByText(R.play));
  expect(await screen.findByText(R.playFailed)).toBeTruthy();
  expect(openURL).not.toHaveBeenCalled();
});
