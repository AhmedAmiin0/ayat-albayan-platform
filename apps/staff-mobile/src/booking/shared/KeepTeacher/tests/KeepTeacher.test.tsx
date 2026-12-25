import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { PROGRAMS } from '@ab/catalog';
import { mockCall } from '@ab/testing/mock-call';
import { maryam } from '@/booking/testing/fixtures';
import { listsFor, omar, onlyWomen } from '@/booking/testing/girls';
import { KeepTeacher } from '@/booking/shared/KeepTeacher';
import { renderWithQuery } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const TITLE = t.trialDate.lastTeacher;
const onKeep = jest.fn();
const nameOf = (teacher: { display_name_ar: string }) => teacher.display_name_ar;
const button = (teacher: { display_name_ar: string }) =>
  screen.queryByRole('button', {
    name: t.booking.mobile.keepTeacher.replace('{teacher}', nameOf(teacher)),
  });
const show = (teacher: { id: string; display_name_ar: string } | null) =>
  renderWithQuery(
    <KeepTeacher
      studentId="s1"
      teacher={teacher && { id: teacher.id, name: nameOf(teacher) }}
      title={TITLE}
      onKeep={onKeep}
    />,
  );

beforeEach(() => {
  mockApi.reset();
  onKeep.mockClear();
});

test('while the lists are on the way nobody is suggested, only a loading line', async () => {
  mockApi.onRead(() => new Promise(() => undefined));
  await show(omar);
  expect(screen.getByText(t.common.loading)).toBeTruthy();
  expect(button(omar)).toBeNull();
  expect(screen.queryByText(TITLE)).toBeNull();
});

test('a teacher of the student’s list is kept with one tap', async () => {
  mockApi.onRead(async () => [maryam, omar]);
  await show(omar);
  await waitFor(() => expect(button(omar)).toBeTruthy());
  expect(screen.getByText(TITLE)).toBeTruthy();
  expect(screen.queryByText(t.common.loading)).toBeNull();
  await fireEvent.press(
    screen.getByRole('button', {
      name: t.booking.mobile.keepTeacher.replace('{teacher}', nameOf(omar)),
    }),
  );
  expect(onKeep).toHaveBeenCalledTimes(1);
});

test('a man whom the girls’ rule leaves out: nothing at all, no empty title (R-OPEN)', async () => {
  const lists = listsFor(onlyWomen);
  mockApi.onRead(async ({ path }) => lists(path));
  await show(omar);
  await waitFor(() => expect(screen.queryByText(t.common.loading)).toBeNull());
  expect(button(omar)).toBeNull();
  expect(screen.queryByText(TITLE)).toBeNull();
});

test('lists that failed say so; asked again they answer', async () => {
  mockApi.onRead(() => Promise.reject(new Error('down')));
  await show(maryam);
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(button(maryam)).toBeNull();
  expect(mockApi.reads()).toHaveLength(PROGRAMS.length);
  mockApi.onRead(async () => [maryam]);
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  await waitFor(() => expect(button(maryam)).toBeTruthy());
  expect(screen.queryByText(t.common.error)).toBeNull();
});

test('only the lists that failed are asked again', async () => {
  const isArabic = (path: string) => path.includes('program=arabic');
  mockApi.onRead(async ({ path }) =>
    isArabic(path) ? Promise.reject(new Error('down')) : [maryam],
  );
  await show(omar);
  await screen.findByText(t.common.error);
  mockApi.clear();
  mockApi.onRead(async () => [omar]);
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  await waitFor(() => expect(button(omar)).toBeTruthy());
  expect(mockApi.reads().every(({ path }) => isArabic(path))).toBe(true);
});

test('no teacher of last time: nothing is asked and nothing stands there', async () => {
  await show(null);
  expect(mockApi.reads()).toEqual([]);
  expect(screen.queryByText(t.common.loading)).toBeNull();
});
