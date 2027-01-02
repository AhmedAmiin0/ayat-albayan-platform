import type { LessonView, PlacePreview } from '@ab/schedule';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { jana, lesson, yusuf } from '@/today/testing/fixtures';
import { StudentPlaceActions } from '@/teaching/places/StudentPlaceActions';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/auth/use-permissions', () => ({ usePermissions: () => () => true }));

const words = t.lessons.place;
const held = { lessons_left: 7, lessons_total: 8, starts_on: '2026-10-20' };
const PREVIEW: PlacePreview = {
  ...{ remaining: 4, owner: false, family_told: true },
  package: { ...held, early: true, booked: { one: 7, remaining: 3 } },
  has_files: { one: false, remaining: true },
};
const found = (id: string, name: string) => ({
  ...{ id, name, code: 'AB-0199', status: 'active', program: 'quran' },
  ...{ tz: 'Asia/Riyadh', created_at: '2026-01-01T00:00:00Z', teacher_name: null },
  ...{ guardian_name: 'أم ليان', guardian_phone: '+966500090099' },
});
const ONE = lesson({ id: 'l1' });
const TWO = lesson({ id: 'l1', students: [yusuf, jana] });
const button = (name: string) => screen.getByRole('button', { name });
const radio = (name: string) => screen.getByRole('radio', { name });

interface Api {
  preview?: PlacePreview | ApiError;
  students?: object[];
}

/** As the server answers: everybody on the lesson. An empty answer would clear the list. */
const placed = ({ students }: LessonView) =>
  students.map((s) => ({ ...s, counted: true, on_lesson: true }));

async function open(shown: LessonView, { preview = PREVIEW, students = placed(shown) }: Api = {}) {
  mockApi.onRead(async ({ path }) => {
    if (path.endsWith('/students')) return { students };
    if (!path.includes('/student-places')) {
      const items = [found('s9', 'ليان'), found(yusuf.id, yusuf.name)];
      return { items, total: 2, page: 1, pageSize: 25 };
    }
    if (preview instanceof ApiError) throw preview;
    return preview;
  });
  await renderWithQuery(<StudentPlaceActions lesson={shown} />);
}

async function pickLayan() {
  await fireEvent.press(button(words.add));
  await fireEvent.changeText(screen.getByLabelText(t.booking.searchStudents), 'ليان');
  const add = { name: `${t.booking.addToLesson} — ليان` };
  await fireEvent.press(await screen.findByRole('button', add));
}

beforeEach(() => {
  mockApi.reset();
  jest.useFakeTimers({ now: new Date('2026-10-01T10:00:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('the money, the first day of the package, the limits and the files are said', async () => {
  await open(ONE);
  await pickLayan();
  const line = (text: string, booked: string) =>
    text.replace('{left}', '7').replace('{booked}', booked);
  expect(await screen.findByText(line(words.packageShort, '7'))).toBeTruthy();
  expect(screen.getByText(new RegExp(words.packageEarly.split('{date}')[0] ?? ''))).toBeTruthy();
  expect(screen.getByText(words.sharedLimits)).toBeTruthy();
  expect(screen.queryByText(words.filesSeen)).toBeNull();
  await fireEvent.press(radio(t.lessons.scope.rule));
  expect(screen.getByText(line(words.packageLeft, '3'))).toBeTruthy();
  expect(screen.getByText(words.filesSeen)).toBeTruthy();
});

test('a student who is on the lesson already is shown as such in the search', async () => {
  await open(ONE);
  await fireEvent.press(button(words.add));
  await fireEvent.changeText(screen.getByLabelText(t.booking.searchStudents), 'يوسف');
  expect(await screen.findByText(words.already)).toBeTruthy();
  expect(screen.queryByText(t.common.notFound)).toBeNull();
});

test('a student on the weekly rule alone has the button, and leaves the rest', async () => {
  const onRule = { id: 's3', name: 'نور', code: null, counted: true, on_lesson: false };
  await open(ONE, { students: [onRule], preview: { ...PREVIEW, remaining: 2 } });
  await fireEvent.press(await screen.findByRole('button', { name: words.remove }));
  await fireEvent.press(await screen.findByRole('radio', { name: new RegExp(words.onRuleOnly) }));
  await screen.findByText(words.removeNotTold);
  mockApi.onWrite(async () => ({ lessons: 2, family_told: false }));
  await fireEvent.press(button(words.removeSubmit));
  await waitFor(() =>
    expect(mockApi.writes()[0]).toMatchObject({
      body: { studentId: 's3', scope: 'remaining', seen: { lessons: 2 } },
    }),
  );
});

test('the student whose package the rule carries: the reason stands in for the choice', async () => {
  await open(TWO, { preview: { ...PREVIEW, remaining: null, owner: true, package: null } });
  await fireEvent.press(button(words.remove));
  await fireEvent.press(await screen.findByRole('radio', { name: yusuf.name }));
  const reason = words.ownerStays.replaceAll('{name}', yusuf.name);
  expect(await screen.findByText(reason)).toBeTruthy();
  expect(screen.queryByRole('radio', { name: t.lessons.scope.rule })).toBeNull();
});

test('a refused preview says why, and the choices hold still while it saves', async () => {
  await open(ONE, { preview: new ApiError(404, { code: 'lesson_not_found' }) });
  await pickLayan();
  expect(await screen.findByText(words.error.lesson_not_found)).toBeTruthy();
  mockApi.onRead(async () => PREVIEW);
  await fireEvent.press(button(t.mobile.retry));
  await screen.findByRole('radio', { name: words.free });
  mockApi.onWrite(() => new Promise(() => undefined));
  await fireEvent.press(button(words.addSubmit));
  await waitFor(() => expect(radio(words.free)).toBeDisabled());
  expect(radio(t.lessons.scope.rule)).toBeDisabled();
  expect(button(words.pickOther)).toBeDisabled();
});
