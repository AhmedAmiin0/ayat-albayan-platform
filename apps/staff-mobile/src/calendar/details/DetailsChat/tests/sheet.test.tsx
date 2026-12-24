import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ApiError, t } from '@ab/mobile-kit';
import { teacherFixture } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { profile } from '@/students/shared/test-data';
import { renderWithQuery } from '@/test/query';
import { jana, lesson } from '@/today/testing/fixtures';
import { LessonDetailsSheet } from '@/calendar/details/LessonDetailsSheet';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const FAMILY = '+966500000005';
const TEACHER = '+966500000006';
const ROUTES: Record<string, unknown> = {
  '/students/s2': { ...profile, id: 's2', guardian: { ...profile.guardian, phone_e164: FAMILY } },
  '/teachers/t1': teacherFixture({ id: 't1', phone_e164: TEACHER }),
};
const one = lesson({ id: 'l-1', students: [jana] });
const ofStudent = `${t.students.family.openChat} — ${jana.name}`;
const ofTeacher = t.inbox.openThread.replace('{name}', one.teacher.display_name_ar);
const onClose = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.onRead(async ({ path }) => {
    if (path in ROUTES) return ROUTES[path];
    throw new ApiError(404);
  });
});

test.each([
  ['the family', ofStudent, FAMILY],
  ['the teacher', ofTeacher, TEACHER],
])('admin: %s’s chat closes the sheet and opens inside the app', async (_who, name, phone) => {
  const order: string[] = [];
  onClose.mockImplementation(() => order.push('close'));
  jest
    .mocked(router.push)
    .mockImplementation((href) =>
      order.push(typeof href === 'string' ? href : JSON.stringify(href)),
    );
  await renderWithQuery(<LessonDetailsSheet lesson={one} role="admin" onClose={onClose} />);
  await fireEvent.press(await screen.findByRole('button', { name }));
  expect(order).toEqual(['close', `/inbox/thread/${encodeURIComponent(phone)}`]);
});

test('a teacher’s sheet has no chat and reads no number', async () => {
  await renderWithQuery(<LessonDetailsSheet lesson={one} role="teacher" onClose={onClose} />);
  await waitFor(() => expect(screen.getAllByText(jana.name).length).toBeGreaterThan(0));
  expect(screen.queryByRole('button', { name: ofStudent })).toBeNull();
  expect(screen.queryByRole('button', { name: ofTeacher })).toBeNull();
  const paths = mockApi.reads().map((r) => r.path);
  expect(paths).not.toContain('/students/s2');
  expect(paths).not.toContain('/teachers/t1');
});

test('opened over the student’s own file: no second family chat, the teacher’s stays', async () => {
  await renderWithQuery(
    <LessonDetailsSheet lesson={one} role="admin" onClose={onClose} hereStudentId={jana.id} />,
  );
  expect(await screen.findByRole('button', { name: ofTeacher })).toBeTruthy();
  expect(screen.queryByRole('button', { name: ofStudent })).toBeNull();
});
