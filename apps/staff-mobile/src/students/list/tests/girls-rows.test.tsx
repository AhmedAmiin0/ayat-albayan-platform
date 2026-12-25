import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { counted } from '@ab/core';
import { pathKey, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { listReads, serveGirls, taughtByMan } from '@/students/list/testing/girls-server';
import { openStudents } from '@/students/list/testing/open-students';
import { createTestQueryClient } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.genderRule;
const ON = '/students?woman=needed';
const hers = (name: string) => W.hersNow.replace('{name}', name);
const choose = (name: string) =>
  screen.findByRole('button', { name: W.chooseWomanFor.replace('{name}', name) });
const LONG = 'فاطمة الزهراء بنت عبد الرحمن بن عبد العزيز الأنصاري';

beforeEach(() => mockApi.reset());

test('a row says who teaches her now and offers a woman, with the lessons left beside it', async () => {
  serveGirls(mockApi, { girls: 1 });
  await openStudents(ON);
  expect(await screen.findByText(hers('عمر'))).toBeTruthy();
  expect(screen.queryByText('أم هدى')).toBeNull();
  expect(await choose('مريم')).toHaveTextContent(W.chooseWoman);
  expect(screen.getByText(counted(t.courseCard.left, 5))).toBeTruthy();
});

test('without the filter the same girl reads as every other row', async () => {
  serveGirls(mockApi, { girls: 1 });
  await openStudents();
  expect(await screen.findByText('مريم')).toBeTruthy();
  expect(screen.queryByText(hers('عمر'))).toBeNull();
  expect(screen.queryByText(W.chooseWoman)).toBeNull();
});

test('the act opens the change of teacher for her current package, still on this page', async () => {
  serveGirls(mockApi, { girls: 1 });
  const path = await openStudents(ON);
  await fireEvent.press(await choose('مريم'));
  expect(await screen.findByRole('header', { name: t.courseActions.teacher.title })).toBeTruthy();
  const asked = mockApi.reads().map((r) => r.path);
  expect(asked).toContain('/students/s5/course-teacher/change');
  expect(path()).toBe('/students');
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  await waitFor(() => expect(screen.queryByText(t.courseActions.teacher.title)).toBeNull());
});

test('a girl without a package: the act opens her file, and no lessons are named', async () => {
  serveGirls(mockApi, { girls: 1, waiting: [taughtByMan({ package_remaining: null })] });
  const path = await openStudents(ON);
  await fireEvent.press(await choose('مريم'));
  expect(path()).toBe('/students/s5');
});

test.each([
  [0, t.courseCard.left.zero],
  [1, t.courseCard.left.one],
  [2, t.courseCard.left.two],
  [11, counted(t.courseCard.left, 11)],
])('%i lessons left are said in words', async (left, words) => {
  serveGirls(mockApi, { girls: 1, waiting: [taughtByMan({ package_remaining: left })] });
  await openStudents(ON);
  expect(await screen.findByText(words)).toBeTruthy();
});

test('no package: nothing stands beside the act', async () => {
  serveGirls(mockApi, { girls: 1, waiting: [taughtByMan({ package_remaining: null })] });
  await openStudents(ON);
  await choose('مريم');
  const words = new RegExp(`^(بقي|${t.courseCard.left.zero})`);
  expect(screen.queryByText(words)).toBeNull();
});

test('a long name is spoken whole on its own act', async () => {
  serveGirls(mockApi, { girls: 1, waiting: [taughtByMan({ name: LONG, man_name: 'أ. عمر' })] });
  await openStudents(ON);
  expect(await choose(LONG)).toBeTruthy();
  expect(screen.getByText(hers('عمر'))).toBeTruthy();
});

test('who may not change a teacher reads the line without the act', async () => {
  serveGirls(mockApi, { girls: 1 });
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'sales', permissions: ['students.read'] });
  await openStudents(ON, client);
  expect(await screen.findByText(hers('عمر'))).toBeTruthy();
  expect(screen.queryByText(W.chooseWoman)).toBeNull();
});

test('a write to the students reads the list and the number again', async () => {
  serveGirls(mockApi, { girls: 1 });
  const client = createTestQueryClient();
  await openStudents(ON, client);
  await screen.findByText('مريم');
  const before = listReads(mockApi).length;
  serveGirls(mockApi, { girls: 0, waiting: [] });
  await client.invalidateQueries({ queryKey: pathKey('/students') });
  expect(await screen.findByRole('header', { name: W.noneWaiting })).toBeTruthy();
  expect(listReads(mockApi).length).toBeGreaterThan(before);
});
