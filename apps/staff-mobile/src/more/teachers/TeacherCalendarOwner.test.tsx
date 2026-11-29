import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { seedFullAccess } from '@/test/staff-me';
import { TeacherCalendarOwner } from './TeacherCalendarOwner';
import { mockCall } from '@ab/testing/mock-call';

// docs/24: admin only.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const T = t.googleSync.teacherCalendar;
const TEACHER = '7f3a4b5c-6d7e-4f80-9a12-b3c4d5e6f701';
const PATH = `/admin/google/teachers/${TEACHER}/calendar-owner`;
const VIEW = {
  teacher_id: TEACHER,
  owner: 'script',
  changed_at: null,
  managed: 4,
  script_event_present: 2,
};

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
  mockApi.onRead(() => VIEW);
});

test('an admin sees the two sources, the warning and the sync status', async () => {
  await renderWithQuery(<TeacherCalendarOwner teacherId={TEACHER} />);
  const script = await screen.findByRole('radio', { name: T.script });
  expect(script.props.accessibilityState).toMatchObject({ checked: true });
  expect(screen.getByRole('radio', { name: T.platform }).props.accessibilityState).toMatchObject({
    checked: false,
  });
  expect(screen.getByText(T.warning)).toBeTruthy();
  expect(screen.getByText(T.managed.replace('{n}', '4'))).toBeTruthy();
  expect(screen.getByText(T.scriptPresent.replace('{n}', '2'))).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: PATH });
});

test('«من المنصة» sends the owner and shows the saved note', async () => {
  mockApi.onWrite(() => ({ ...VIEW, owner: 'platform' }));
  await renderWithQuery(<TeacherCalendarOwner teacherId={TEACHER} />);
  await fireEvent.press(await screen.findByRole('radio', { name: T.platform }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PUT',
      path: PATH,
      body: { owner: 'platform' },
    }),
  );
  expect(await screen.findByText(T.saved)).toBeTruthy();
  expect(screen.getByRole('radio', { name: T.platform }).props.accessibilityState).toMatchObject({
    checked: true,
  });
});

test('hidden for anyone but a base-role admin, with no request', async () => {
  const client = createTestQueryClient({ meFromApi: true });
  seedFullAccess(client, 'assistant');
  await renderWithQuery(<TeacherCalendarOwner teacherId={TEACHER} />, client);
  expect(screen.queryByText(T.title)).toBeNull();
  expect(mockApi.reads()).toHaveLength(0);
});
