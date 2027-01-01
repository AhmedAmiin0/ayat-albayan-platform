import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { listReads, serveGirls } from '@/students/list/testing/girls-server';
import { openStudents } from '@/students/list/testing/open-students';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.genderRule;
const L = t.mobileStudentFile.list;
const ON = '/students?woman=needed';
const chipName = t.mobile.filters.remove.replace('{name}', W.filter);
const chip = () => screen.queryByRole('button', { name: chipName });
const choice = () => screen.queryByRole('tab', { name: W.filter });
const countReads = () =>
  mockApi.reads().filter((r) => r.path.startsWith('/students/status-counts'));
const openPanel = async () => {
  await screen.findByText('هدى');
  await fireEvent.press(screen.getByText(L.filtersShow));
};

beforeEach(() => mockApi.reset());

test('the filter stands in the panel; on, it is counted and a chip takes it away', async () => {
  serveGirls(mockApi, { girls: 0 });
  await openStudents();
  await openPanel();
  await fireEvent.press(screen.getByRole('tab', { name: W.filter }));
  await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('woman=needed'));
  await fireEvent.press(screen.getByText(L.filtersHide));
  expect(screen.getByText(L.active.replace('{n}', '1'))).toBeTruthy();
  expect(screen.getByRole('button', { name: L.clear })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: chipName }));
  await waitFor(() => expect(chip()).toBeNull());
  expect(screen.getByText(L.filtersShow)).toBeTruthy();
});

test('the chip has a line of its own: beside the two buttons a narrow phone cuts it off', async () => {
  serveGirls(mockApi, { girls: 1 });
  await openStudents(ON);
  await screen.findByText('مريم');
  const buttons = within(screen.getByTestId('student-filter-buttons'));
  expect(buttons.getByRole('button', { name: L.clear })).toBeTruthy();
  expect(buttons.queryByRole('button', { name: chipName })).toBeNull();
  expect(chip()).toBeTruthy();
});

test('«الكل» of its own group takes it away too', async () => {
  serveGirls(mockApi, { girls: 2 });
  await openStudents(ON);
  await screen.findByText('مريم');
  await fireEvent.press(screen.getByText(L.active.replace('{n}', '1')));
  await fireEvent.press(screen.getByRole('tab', { name: t.studentLists.all }));
  await waitFor(() => expect(listReads(mockApi).at(-1)).not.toContain('woman'));
});

test.each([
  ['the rule is off', null],
  ['the server says nothing', undefined],
])('no such filter while %s', async (_case, girls) => {
  serveGirls(mockApi, girls === undefined ? {} : { girls });
  await openStudents();
  await openPanel();
  expect(screen.getByRole('tab', { name: t.students.weeklyYes })).toBeTruthy();
  expect(choice()).toBeNull();
});

test('the panel keeps a filter that is on while its answer is still on the way', async () => {
  mockApi.onRead(() => new Promise(() => undefined));
  await openStudents(ON);
  await fireEvent.press(screen.getByText(L.active.replace('{n}', '1')));
  expect(choice()).toBeTruthy();
});

test('the panel does not jump while the answer of another filter is on the way', async () => {
  serveGirls(mockApi, { girls: 4 });
  await openStudents();
  await openPanel();
  mockApi.onRead(() => new Promise(() => undefined));
  await fireEvent.press(screen.getByRole('tab', { name: t.students.weeklyYes }));
  await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('weekly=yes'));
  expect(choice()).toBeTruthy();
  expect(screen.getByText(W.withMan.replace('{n}', '4'))).toBeTruthy();
});

test('while it is on the kinds stand without numbers and nobody asks for them', async () => {
  serveGirls(mockApi, { girls: 1 });
  await openStudents(ON);
  expect(await screen.findByText('مريم')).toBeTruthy();
  expect(screen.getByRole('tab', { name: t.enums.studentStatus.active })).toBeTruthy();
  expect(countReads()).toEqual([]);
});

test('the numbers read before do not stay on the kinds', async () => {
  serveGirls(mockApi, { girls: 1 });
  await openStudents();
  expect(await screen.findByRole('tab', { name: `${L.statusAll} 36` })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: W.showThem }));
  expect(await screen.findByRole('tab', { name: L.statusAll })).toBeTruthy();
});

test('nobody waits: the decided words, with no other filter and no search', async () => {
  serveGirls(mockApi, { girls: 0, waiting: [] });
  await openStudents(ON);
  expect(await screen.findByRole('header', { name: W.noneWaiting })).toBeTruthy();
});

test('nobody within another filter too: only «no result», others may still wait', async () => {
  serveGirls(mockApi, { girls: 2, waiting: [] });
  await openStudents(`${ON}&status=trial`);
  expect(await screen.findByRole('header', { name: t.common.notFound })).toBeTruthy();
  expect(screen.queryByText(W.noneWaiting)).toBeNull();
});

test('nobody under a search: only «no result»', async () => {
  serveGirls(mockApi, { girls: 2, waiting: [] });
  await openStudents(ON);
  const field = screen.getByLabelText(t.students.searchPlaceholder);
  await fireEvent.changeText(field, 'هدى');
  await fireEvent(field, 'submitEditing');
  expect(await screen.findByRole('header', { name: t.common.notFound })).toBeTruthy();
});

test('the rule was switched off meanwhile: everybody, a line that says so, and the chip', async () => {
  serveGirls(mockApi, { girls: null });
  await openStudents(ON);
  expect(await screen.findByText(W.filterGone)).toBeTruthy();
  expect(screen.getByText('هدى')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: chipName }));
  await waitFor(() => expect(screen.queryByText(W.filterGone)).toBeNull());
  expect(chip()).toBeNull();
});
