import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { counts, listReads, serveGirls } from '@/students/list/testing/girls-server';
import { openStudents } from '@/students/list/testing/open-students';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.genderRule;
const line = (n: number) => W.withMan.replace('{n}', String(n));
const showThem = () => screen.queryByRole('button', { name: W.showThem });

beforeEach(() => mockApi.reset());

test('girls whom a man teaches: one line over the list says how many (R-OPEN-02)', async () => {
  serveGirls(mockApi, { girls: 3 });
  await openStudents();
  expect(await screen.findByText(line(3))).toBeTruthy();
  expect(showThem()).toBeTruthy();
});

test.each([
  ['nobody is left', 0],
  ['men may teach girls too', null],
  ['the server is older and says nothing', undefined],
])('no line while %s', async (_case, girls) => {
  serveGirls(mockApi, girls === undefined ? {} : { girls });
  await openStudents();
  expect(await screen.findByText('هدى')).toBeTruthy();
  expect(showThem()).toBeNull();
});

test('«اعرضهن» lists them on this page with every kind, and the line goes', async () => {
  serveGirls(mockApi, { girls: 3 });
  await openStudents();
  const trial = `${t.enums.studentStatus.trial} ${counts.trial}`;
  await fireEvent.press(await screen.findByRole('tab', { name: trial }));
  await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('status=trial'));
  await fireEvent.press(screen.getByRole('button', { name: W.showThem }));
  await waitFor(() =>
    expect(listReads(mockApi).at(-1)).toBe('/students?woman=needed&page=1&pageSize=25'),
  );
  await waitFor(() => expect(showThem()).toBeNull());
  const all = screen.getByRole('tab', { name: t.mobileStudentFile.list.statusAll });
  expect(all.props.accessibilityState).toMatchObject({ selected: true });
});

test('«اعرضهن» takes away the search and every other filter, which would hide some of them', async () => {
  serveGirls(mockApi, { girls: 3 });
  await openStudents('/students?program=quran&sort=name');
  const field = () => screen.getByLabelText(t.students.searchPlaceholder);
  await screen.findByText(line(3));
  await fireEvent.changeText(field(), 'هدى');
  await fireEvent(field(), 'submitEditing');
  await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('search='));
  await fireEvent.press(await screen.findByRole('button', { name: W.showThem }));
  await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('woman=needed'));
  expect(listReads(mockApi).at(-1)).not.toMatch(/search|program/);
  expect(listReads(mockApi).at(-1)).toContain('sort=name');
  expect(field().props.value).toBe('');
});
