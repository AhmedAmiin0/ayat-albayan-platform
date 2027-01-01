import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { PROGRAMS } from '@ab/catalog';
import { mockCall } from '@ab/testing/mock-call';
import { maryam } from '@/booking/testing/fixtures';
import { listsFor, omar, onlyWomen } from '@/booking/testing/girls';
import { renderWithQuery } from '@/test/query';
import type { MakeupSource } from './makeup-draft';
import { MakeupWizard } from './MakeupWizard';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
}));

const missedWith = (teacher: { id: string; display_name_ar: string }): MakeupSource => ({
  lessonId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  studentId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  studentName: 'سهيلة',
  tz: 'Asia/Riyadh',
  missedAt: '2026-09-27T14:00:00.000Z',
  durationMin: 60,
  teacherId: teacher.id,
  teacherName: teacher.display_name_ar,
});
const keep = (name: string) =>
  screen.queryByRole('button', { name: t.booking.mobile.keepTeacher.replace('{teacher}', name) });
const lists = listsFor(onlyWomen);

beforeEach(() => {
  mockApi.clear();
  mockApi.onRead(async ({ path }) => lists(path));
});

test('a man who stood in once is not offered again for a girl (R-OPEN)', async () => {
  await renderWithQuery(<MakeupWizard source={missedWith(omar)} />);
  expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
  await waitFor(() => expect(keep(omar.display_name_ar)).toBeNull());
  expect(screen.getByText(maryam.display_name_ar)).toBeTruthy();
});

test('a man who teaches another program is not offered again either', async () => {
  const inArabic = listsFor(onlyWomen);
  const inOthers = listsFor(onlyWomen, [maryam]);
  mockApi.onRead(async ({ path }) => (path.includes('program=arabic') ? inArabic : inOthers)(path));
  await renderWithQuery(<MakeupWizard source={missedWith(omar)} />);
  expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
  await waitFor(() => expect(keep(omar.display_name_ar)).toBeNull());
});

test.each([
  ['for anybody', (path: string) => !path.includes('studentId=')],
  ['of her own', (path: string) => path.includes('studentId=')],
])('one list %s that failed hides nothing the others say', async (_which, isHit) => {
  mockApi.onRead(async ({ path }) =>
    path.includes('program=arabic') && isHit(path)
      ? Promise.reject(new Error('down'))
      : lists(path),
  );
  await renderWithQuery(<MakeupWizard source={missedWith(omar)} />);
  expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
  await waitFor(() => expect(keep(omar.display_name_ar)).toBeNull());
});

test('he stays hidden while a list that failed is asked again', async () => {
  const isHit = (path: string) => /program=arabic.*studentId=/.test(path);
  const askedAgain = jest.fn(() => new Promise<never>(() => undefined));
  mockApi.onRead(async ({ path }) => (isHit(path) ? Promise.reject(new Error()) : lists(path)));
  await renderWithQuery(<MakeupWizard source={missedWith(omar)} />);
  await waitFor(() => expect(keep(omar.display_name_ar)).toBeNull());
  mockApi.onRead(async ({ path }) => (isHit(path) ? askedAgain() : lists(path)));
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.program.arabic }));
  await waitFor(() => expect(askedAgain).toHaveBeenCalled());
  expect(keep(omar.display_name_ar)).toBeNull();
});

test('the woman picked in his place may be kept after going back', async () => {
  await renderWithQuery(<MakeupWizard source={missedWith(omar)} />);
  await waitFor(() => expect(keep(omar.display_name_ar)).toBeNull());
  await fireEvent.press(await screen.findByText(maryam.display_name_ar));
  expect(await screen.findByText(t.booking.mobile.noSlots)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  await waitFor(() => expect(keep(maryam.display_name_ar)).toBeTruthy());
});

test('her man of another program is no longer suggested, yet stands in her list as hers', async () => {
  const hers = [{ ...omar, girl_list: 'women_only' as const, current_man: true }];
  const [inArabic, inOthers] = [listsFor(hers), listsFor(onlyWomen, [maryam])];
  mockApi.onRead(async ({ path }) => (path.includes('program=arabic') ? inArabic : inOthers)(path));
  await renderWithQuery(<MakeupWizard source={missedWith(omar)} />);
  await waitFor(() => expect(mockApi.reads()).toHaveLength(PROGRAMS.length));
  expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
  expect(keep(omar.display_name_ar)).toBeNull();
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.program.arabic }));
  const marked = `${omar.display_name_ar} · ${t.genderRule.hers}`;
  await fireEvent.press(await screen.findByText(marked));
  expect(await screen.findByText(t.booking.mobile.noSlots)).toBeTruthy();
});

test('while her lists are on the way the man of the missed lesson is not suggested', async () => {
  mockApi.onRead(() => new Promise(() => undefined));
  await renderWithQuery(<MakeupWizard source={missedWith(omar)} />);
  expect(screen.getAllByText(t.common.loading).length).toBeGreaterThan(0);
  expect(keep(omar.display_name_ar)).toBeNull();
});

test('a teacher who left is not offered for a girl: nobody knows whether he was a man', async () => {
  const away = { id: '12121212-1212-4212-8212-121212121212', display_name_ar: 'هدى' };
  await renderWithQuery(<MakeupWizard source={missedWith(away)} />);
  expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
  await waitFor(() => expect(mockApi.reads()).toHaveLength(2 * PROGRAMS.length));
  await waitFor(() => expect(screen.queryByText(t.common.loading)).toBeNull());
  expect(keep(away.display_name_ar)).toBeNull();
});
