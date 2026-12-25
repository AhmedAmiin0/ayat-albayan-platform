import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { BookingTeacherOption } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { maryam } from '@/booking/testing/fixtures';
import { omar, onlyWomen } from '@/booking/testing/girls';
import { TeacherStep, type TeacherStepProps } from '@/booking/trial/components/TeacherStep';
import { renderWithQuery } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const words = t.genderRule;
const onPick = jest.fn();
const GIRL = { gender: 'female' } as const;
const serve = (cards: readonly BookingTeacherOption[]) => mockApi.onRead(async () => cards);
const show = (over: Partial<TeacherStepProps> = {}) =>
  renderWithQuery(
    <TeacherStep
      program="quran"
      gender={null}
      students={[GIRL]}
      onFilter={jest.fn()}
      onPick={onPick}
      {...over}
    />,
  );
const genderPills = () => screen.queryByText(t.booking.genderPref);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

test('a girl is asked for by her gender: the note stands in place of the teacher’s gender', async () => {
  serve(onlyWomen);
  await show();
  expect(await screen.findByText(words.listNote)).toBeTruthy();
  expect(genderPills()).toBeNull();
  const path = '/booking/teachers?program=quran&studentGender=female';
  expect(mockApi.reads()).toEqual([{ method: 'GET', path }]);
});

test('the man who teaches her today is named so, and the note says how long he may stay', async () => {
  serve([{ ...omar, girl_list: 'women_only', current_man: true }, ...onlyWomen]);
  await show({ students: [{ id: 's-1' }] });
  expect(await screen.findByText(`${words.listNote} ${words.hersNote}`)).toBeTruthy();
  await fireEvent.press(screen.getByText(`${omar.display_name_ar} · ${words.hers}`));
  expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: omar.id }));
});

test('with the rule off women come first, each row says who, and the choice of gender stays', async () => {
  const first = { girl_list: 'women_first' } as const;
  serve([
    { ...maryam, ...first },
    { ...omar, ...first },
  ]);
  await show();
  expect(await screen.findByText(`${maryam.display_name_ar} · ${words.woman}`)).toBeTruthy();
  expect(screen.getByText(`${omar.display_name_ar} · ${words.man}`)).toBeTruthy();
  expect(genderPills()).toBeTruthy();
  expect(screen.queryByText(words.listNote)).toBeNull();
});

test('no woman is free for a girl; for a boy the list is just empty', async () => {
  serve([]);
  await show();
  expect(await screen.findByText(words.nobody)).toBeTruthy();
  await screen.unmount();
  await show({ students: [{ gender: 'male' }] });
  expect(await screen.findByText(t.booking.noTeachers)).toBeTruthy();
});

test('no woman is free for a girl of whom the page knows only the file', async () => {
  mockApi.onRead(async ({ path }) => (path.includes('studentId=') ? [] : [omar]));
  await show({ students: [{ id: 's-1' }] });
  expect(await screen.findByText(words.nobody)).toBeTruthy();
});

test.each([
  ['known by her gender', GIRL],
  ['known by her file', { id: 's-1' }],
])(
  'nobody for a girl %s: the decided words alone, no choice of a gender above',
  async (_, child) => {
    mockApi.onRead(async ({ path }) => (/student(Id|Gender)=/.test(path) ? [] : [omar]));
    await show({ students: [child] });
    expect(await screen.findAllByText(words.nobody)).toHaveLength(1);
    expect(genderPills()).toBeNull();
    expect(screen.queryByRole('radio', { name: t.teachers.genderLabel.male })).toBeNull();
    expect(screen.queryByText(words.listNote)).toBeNull();
    expect(screen.queryByText(t.booking.noTeachers)).toBeNull();
  },
);

test('the choice of a gender does not flash up while the second question is on its way', async () => {
  mockApi.onRead(async ({ path }) =>
    path.includes('studentId=') ? [] : new Promise(() => undefined),
  );
  await show({ students: [{ id: 's-1' }] });
  await waitFor(() => expect(mockApi.reads()).toHaveLength(2));
  expect(screen.getByText(t.common.loading)).toBeTruthy();
  expect(genderPills()).toBeNull();
});

test('no woman is free where a woman was wished for, whoever the student is', async () => {
  serve([]);
  await show({ students: [{ id: 's-1' }], gender: 'female' });
  expect(await screen.findByText(words.nobody)).toBeTruthy();
});

test('a second question that failed is no answer: one tap asks again', async () => {
  const asks = (path: string) => (path.includes('studentId=') ? [] : Promise.reject(new Error()));
  mockApi.onRead(async ({ path }) => asks(path));
  await show({ students: [{ id: 's-1' }] });
  const retry = await screen.findByRole('button', { name: t.mobile.retry });
  expect(screen.queryByText(t.booking.noTeachers)).toBeNull();
  mockApi.onRead(async ({ path }) => (path.includes('studentId=') ? [] : [omar]));
  await fireEvent.press(retry);
  expect(await screen.findByText(words.nobody)).toBeTruthy();
});

test('a group gets the teachers who may teach every child: one list per child', async () => {
  mockApi.onRead(async ({ path }) => (path.includes('studentId=s-2') ? onlyWomen : [maryam, omar]));
  await show({ students: [{ gender: 'male' }, { id: 's-2' }] });
  expect(await screen.findByText(maryam.display_name_ar)).toBeTruthy();
  expect(screen.queryByText(omar.display_name_ar)).toBeNull();
  expect(mockApi.reads()).toHaveLength(2);
});

test('a list that failed is asked again with one tap', async () => {
  mockApi.onRead(async () => Promise.reject(new Error('down')));
  await show();
  const retry = await screen.findByRole('button', { name: t.mobile.retry });
  serve(onlyWomen);
  await fireEvent.press(retry);
  await waitFor(() => expect(screen.getByText(maryam.display_name_ar)).toBeTruthy());
});
