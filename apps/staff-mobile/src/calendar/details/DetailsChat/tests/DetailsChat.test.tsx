import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, pathKey, t } from '@ab/mobile-kit';
import { teacherFixture } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { router } from 'expo-router';
import { InChatProvider, TreeBaseProvider } from '@/core/nav/tree-base';
import { details } from '@/sales/sales/student/fixtures';
import { profile } from '@/students/shared/test-data';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { DetailsChat } from '@/calendar/details/DetailsChat/DetailsChat';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const FAMILY = '+966500000003';
const TEACHER = '+966500000004';
const guardian = { ...profile.guardian, phone_e164: FAMILY };
const salesStudent = details().student;
const ROUTES: Record<string, unknown> = {
  '/students/s1': { ...profile, guardian },
  '/teachers/t1': teacherFixture({ id: 't1', phone_e164: TEACHER }),
  '/sales/students/s1': details({ student: { ...salesStudent, guardian_phone: FAMILY } }),
};
const STUDENT = `${t.students.family.openChat} — هدى`;
const ofTeacher = t.inbox.openThread.replace('{name}', 'أ. معلمة');
const onLeave = jest.fn();

const profileReads = () =>
  mockApi.reads().filter((r) => Object.keys(ROUTES).some((path) => r.path.startsWith(path)));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.onRead(async ({ path }) => {
    if (path in ROUTES) return ROUTES[path];
    throw new ApiError(404);
  });
});

const student = { who: 'student', id: 's1', name: 'هدى', onLeave } as const;
const teacher = { who: 'teacher', id: 't1', name: 'أ. معلمة', onLeave } as const;

const pushed = (href: unknown) => (typeof href === 'string' ? href : JSON.stringify(href));

test.each([
  { role: 'admin', tree: '', who: student, name: STUDENT, phone: FAMILY },
  { role: 'admin', tree: '', who: teacher, name: ofTeacher, phone: TEACHER },
  { role: 'sales', tree: '/sales', who: student, name: STUDENT, phone: FAMILY },
] as const)('$role tree «$tree»: closes the sheet, then opens the chat', async (row) => {
  const order: string[] = [];
  onLeave.mockImplementation(() => order.push('leave'));
  jest.mocked(router.push).mockImplementation((href) => order.push(pushed(href)));
  await renderWithQuery(
    <TreeBaseProvider value={row.tree}>
      <DetailsChat role={row.role} {...row.who} />
    </TreeBaseProvider>,
  );
  await fireEvent.press(await screen.findByRole('button', { name: row.name }));
  expect(order).toEqual(['leave', `${row.tree}/inbox/thread/${encodeURIComponent(row.phone)}`]);
});

test.each([
  ['student', student],
  ['teacher', teacher],
] as const)("a teacher's sheet, the %s: no button, no request", async (_who, who) => {
  await renderWithQuery(<DetailsChat role="teacher" {...who} />);
  expect(profileReads()).toEqual([]);
  expect(screen.queryByRole('button')).toBeNull();
});

test('without inbox.read: no button and no profile read', async () => {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['students.read'] });
  await renderWithQuery(<DetailsChat role="admin" {...student} />, client);
  expect(profileReads()).toEqual([]);
  expect(screen.queryByRole('button')).toBeNull();
});

test('above a chat: no button and no read', async () => {
  await renderWithQuery(
    <InChatProvider>
      <DetailsChat role="admin" {...student} />
    </InChatProvider>,
  );
  expect(profileReads()).toEqual([]);
  expect(screen.queryByRole('button')).toBeNull();
});

test('a teacher without a phone, or without an id: no button', async () => {
  ROUTES['/teachers/t2'] = teacherFixture({ id: 't2', phone_e164: null });
  await renderWithQuery(<DetailsChat role="admin" {...teacher} id="t2" />);
  await waitFor(() => expect(profileReads()).toHaveLength(1));
  expect(screen.queryByRole('button')).toBeNull();
  await renderWithQuery(<DetailsChat role="admin" {...teacher} id={undefined} />);
  expect(screen.queryByRole('button')).toBeNull();
});
