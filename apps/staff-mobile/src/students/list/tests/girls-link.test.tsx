import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { act } from 'expo-router/testing-library';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { listReads, serveGirls } from '@/students/list/testing/girls-server';
import { openStudents } from '@/students/list/testing/open-students';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const LINK = '/students?woman=needed';
const GIRLS = '/students?woman=needed&page=1&pageSize=25';
const chip = t.mobile.filters.remove.replace('{name}', t.genderRule.filter);
const go = (href: '/more' | typeof LINK) => act(async () => router.navigate(href));

beforeEach(() => {
  mockApi.reset();
  serveGirls(mockApi, { girls: 1 });
});

test('the link opens the list on the girls at once, every kind, with no other read first', async () => {
  await openStudents(LINK);
  expect(await screen.findByText('مريم')).toBeTruthy();
  expect(listReads(mockApi)).toEqual([GIRLS]);
  expect(screen.getByRole('button', { name: chip })).toBeTruthy();
});

test('the link shows them all again after the filter was taken away', async () => {
  await openStudents(LINK);
  await fireEvent.press(await screen.findByRole('button', { name: chip }));
  await waitFor(() => expect(listReads(mockApi).at(-1)).not.toContain('woman'));
  await go('/more');
  await go(LINK);
  expect(await screen.findByRole('button', { name: chip })).toBeTruthy();
});

test('the link replaces the filters of before, so nobody is hidden by them', async () => {
  await openStudents('/students?status=trial&program=quran');
  await waitFor(() => expect(listReads(mockApi).at(-1)).toContain('status=trial'));
  await go('/more');
  await go(LINK);
  await waitFor(() => expect(listReads(mockApi).at(-1)).toBe(GIRLS));
});

test('a broken value in the link is no filter', async () => {
  await openStudents('/students?woman=yes&sort=age');
  expect(await screen.findByText('هدى')).toBeTruthy();
  expect(listReads(mockApi)).toEqual(['/students?page=1&pageSize=25']);
});
