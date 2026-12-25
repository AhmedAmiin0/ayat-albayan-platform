import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ltr, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { familyOf, kid, KID2, openSub, salesQuote } from '@/sales-subscribe/testing/fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const m = t.salesMoney;
const TRIAL = '7a000000-0000-4000-8000-000000000001';
const OTHER = '7a000000-0000-4000-8000-000000000002';
const creates = () =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter((c: unknown[]) => c[1] === '/sales/subscriptions')
    .map((c) => c[2] as Record<string, unknown>);
const TEACHERS = [
  { id: TRIAL, name: 'أبرار' },
  { id: OTHER, name: 'هدى' },
];
const isTeachers = (path: string) => path.startsWith('/sales/subscriptions/teachers');
const answer = (teacherId: string | null, teachers: unknown[] = TEACHERS) =>
  mockApi.onRead(async ({ path }) =>
    isTeachers(path) ? teachers : familyOf(kid({ teacher_id: teacherId })),
  );
const save = async () =>
  fireEvent.press(await screen.findByRole('button', { name: m.saveSubscription, disabled: false }));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onWrite(async ({ method: _m, path }) =>
    path === '/sales/subscriptions/quote' ? salesQuote : openSub(),
  );
});

// The assistant assigns the teacher when the student subscribes (the chat opens after).
test('«المعلم/ة» starts on the trial’s teacher and is sent with the package', async () => {
  answer(TRIAL);
  await renderWithQuery(<SalesSubscribeScreen />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByRole('radio', { name: 'أبرار', checked: true })).toBeTruthy();
  expect(screen.getByText(m.teacherHint)).toBeTruthy();
  await save();
  await waitFor(() => expect(creates()[0]).toMatchObject({ teacherId: TRIAL }));
});

test('a girl whose trial was with a man: he is shown as hers, never chosen beforehand (R-OPEN)', async () => {
  const girl = { girl_list: 'women_only' };
  answer(TRIAL, [
    { ...TEACHERS[0], ...girl, gender: 'male', current_man: true },
    { ...TEACHERS[1], ...girl, gender: 'female' },
  ]);
  await renderWithQuery(<SalesSubscribeScreen />, createTestQueryClient({ meFromApi: true }));
  const hers = `أبرار · ${t.genderRule.hers}`;
  expect(await screen.findByRole('radio', { name: hers, checked: false })).toBeTruthy();
  expect(screen.getByRole('radio', { name: t.genderRule.hersStays, checked: true })).toBeTruthy();
  expect(screen.queryByRole('radio', { name: m.teacherNone })).toBeNull();
  const rule = `${t.genderRule.listNote} ${t.genderRule.hersNote}`;
  expect(screen.getByText(rule)).toBeTruthy();
  const asked = mockApi.reads().filter(({ path }) => isTeachers(path));
  expect(asked.map(({ path }) => path)).toEqual([
    `/sales/subscriptions/teachers?studentId=${kid().id}`,
  ]);
  await save();
  await waitFor(() => expect(creates()).toHaveLength(1));
  expect(creates()[0]).not.toHaveProperty('teacherId');
});

test('another teacher picked is sent instead', async () => {
  answer(TRIAL);
  await renderWithQuery(<SalesSubscribeScreen />, createTestQueryClient({ meFromApi: true }));
  await fireEvent.press(await screen.findByRole('radio', { name: 'هدى' }));
  await save();
  await waitFor(() => expect(creates()[0]).toMatchObject({ teacherId: OTHER }));
});

test('no teacher yet: «لم يُعيَّن معلم/ة بعد» is picked and nothing is assigned', async () => {
  answer(null);
  await renderWithQuery(<SalesSubscribeScreen />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByRole('radio', { name: m.teacherNone, checked: true })).toBeTruthy();
  await save();
  await waitFor(() => expect(creates()).toHaveLength(1));
  expect(creates()[0]).not.toHaveProperty('teacherId');
});

test('a second child is asked for by herself: the first one’s teachers do not stand in', async () => {
  const second = kid({ id: KID2, code: 'AB-0202', name: 'سلمى' });
  const pill = ({ name, code }: typeof second) => `${name} · ${ltr(code)}`;
  mockApi.onRead(({ path }) => {
    if (!isTeachers(path)) return Promise.resolve(familyOf(kid(), second));
    return path.includes(KID2) ? new Promise(() => undefined) : Promise.resolve(TEACHERS);
  });
  await renderWithQuery(<SalesSubscribeScreen />, createTestQueryClient({ meFromApi: true }));
  await fireEvent.press(await screen.findByRole('radio', { name: pill(kid()) }));
  expect(await screen.findByRole('radio', { name: 'هدى' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: pill(second) }));
  await waitFor(() => expect(screen.queryByRole('radio', { name: 'هدى' })).toBeNull());
  const asked = mockApi.reads().filter(({ path }) => isTeachers(path));
  expect(asked.map(({ path }) => path)).toEqual(
    [kid().id, KID2].map((id) => `/sales/subscriptions/teachers?studentId=${id}`),
  );
});
