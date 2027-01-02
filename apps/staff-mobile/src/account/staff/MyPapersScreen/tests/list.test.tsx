import { mockCall } from '@ab/testing/mock-call';
import { aPaper } from '@ab/shared/testing';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { MyPapersScreen } from '@/account/staff';
import { IDENTITY, myPapers, RESIDENCE } from '@/account/staff/testing/papers.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
}));

const M = t.hr.phone.papers;
const PATH = '/hr/me/papers';

function clientOn() {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: true, hr_staff_file_enabled: true });
  return client;
}
const show = () => renderWithQuery(<MyPapersScreen home="/more/account" />, clientOn());

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('each paper: its name, its last day and its state as a word', async () => {
  const id = (n: number) => `f2000000-0000-4000-8000-00000000000${n}`;
  mockApi.answer(
    'GET',
    PATH,
    myPapers([
      aPaper().named(id(1)).valid().build(),
      aPaper().named(id(2)).of(RESIDENCE).until('2027-01-10', 12).build(),
      aPaper().named(id(3)).titled('شهادة خبرة').ended('2026-11-01', 60).build(),
      aPaper().named(id(4)).titled('هوية جديدة').waiting().build(),
    ]),
  );
  await show();
  expect(await screen.findByText('إقامة')).toBeTruthy();
  for (const state of ['valid', 'ending', 'ended', 'waiting'] as const) {
    expect(screen.getByText(t.hr.papers.states[state])).toBeTruthy();
  }
  expect(screen.getByText(M.lastDay.replace('{date}', '10 يناير 2027'))).toBeTruthy();
  expect(screen.getByText(M.waitingNote)).toBeTruthy();
});

test('without a waiting paper nothing speaks of waiting', async () => {
  mockApi.answer('GET', PATH, myPapers([aPaper().build()]));
  await show();
  await screen.findByText(IDENTITY.name_ar);
  expect(screen.queryByText(M.waitingNote)).toBeNull();
});

test('a missing kind is asked for; once sent it waits in the list instead', async () => {
  mockApi.answer('GET', PATH, myPapers([], [IDENTITY.id, RESIDENCE.id]));
  await show();
  expect(await screen.findByText(M.needed)).toBeTruthy();
  expect(screen.getByText(M.empty)).toBeTruthy();
  const waiting = aPaper().of(RESIDENCE).waiting().build();
  mockApi.answer('GET', PATH, myPapers([waiting], [IDENTITY.id, RESIDENCE.id]));
  const pull = screen.getByTestId('refresh-page').props.refreshControl.props;
  await act(async () => pull.onRefresh());
  expect(await screen.findByText(t.hr.papers.states.waiting)).toBeTruthy();
  expect(screen.getAllByText(RESIDENCE.name_ar)).toHaveLength(1);
  expect(screen.getByText(IDENTITY.name_ar)).toBeTruthy();
});

test('with no kind to choose nothing can be sent, so no form is offered', async () => {
  mockApi.answer('GET', PATH, { ...myPapers([]), kinds: [] });
  await show();
  expect(await screen.findByText(M.empty)).toBeTruthy();
  expect(screen.queryByRole('button', { name: M.add })).toBeNull();
});

test('back returns to the account it was opened from', async () => {
  mockApi.answer('GET', PATH, myPapers([]));
  await show();
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  expect(router.replace).toHaveBeenCalledWith('/more/account');
});
