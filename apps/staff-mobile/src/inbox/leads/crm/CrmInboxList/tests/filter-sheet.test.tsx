import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { aTeamPerson } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CrmInboxList } from '@/inbox/leads/crm/CrmInboxList';
import { answerCrm, crmClient, crmRequests, teamOf } from '@/inbox/leads/crm/testing/crm-test-kit';
import { listPaths, queryOf } from './list-setup';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const F = t.mobile.filters;
const C = t.crm.inbox.channel;
const ZAHRA = aTeamPerson().as({ id: 'b1000000-0000-4000-8000-0000000000b1', name: 'زهراء' });
const lastQuery = () => queryOf(listPaths(crmRequests(mockApi).map((r) => r.path)).at(-1) ?? '');
const button = (count: number) =>
  screen.getByRole('button', { name: count === 0 ? F.button : `${F.button}، ${counted(count)}` });
const counted = (n: number) => (n === 1 ? F.active.one : F.active.two);
const chipName = (name: string) => F.remove.replace('{name}', name);

beforeEach(() => {
  mockApi.reset();
  answerCrm(mockApi, { team: teamOf({ people: [ZAHRA.withOpen(4).build()] }) });
});

async function openSheet(count = 0) {
  await fireEvent.press(button(count));
  expect(screen.getByRole('header', { name: t.crm.inbox.screen.filterTitle })).toBeTruthy();
}

test('the filters sit behind one button: no channel or person pills over the list', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await waitFor(() => expect(lastQuery().tab).toBe('all'));
  expect(screen.queryByLabelText(t.crm.inbox.screen.channels)).toBeNull();
  expect(screen.queryByTestId('team-now')).toBeNull();
  expect(screen.queryByTestId('crm-list-menu')).toBeNull();
  expect(screen.queryByTestId('filter-chips')).toBeNull();
  expect(screen.queryByTestId('crm-filter-button-badge')).toBeNull();
});

test('a channel and a person apply at once; the badge counts both, a chip each', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await waitFor(() => expect(lastQuery().tab).toBe('all'));
  await openSheet();
  await fireEvent.press(screen.getByRole('tab', { name: C.whatsapp }));
  await waitFor(() => expect(lastQuery().channel).toBe('whatsapp'));
  await fireEvent.press(await screen.findByText('زهراء 4'));
  await waitFor(() => expect(lastQuery()).toMatchObject({ assignee: ZAHRA.build().id }));
  expect(screen.getByTestId('crm-filter-button-badge')).toHaveTextContent('2');
  expect(button(2)).toBeTruthy();
  expect(screen.getByRole('button', { name: chipName(C.whatsapp) })).toBeTruthy();
  expect(screen.getByRole('button', { name: chipName('زهراء') })).toBeTruthy();
});

test('a chip’s ✕ clears its own filter only', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await openSheet();
  await fireEvent.press(screen.getByRole('tab', { name: C.whatsapp }));
  await fireEvent.press(await screen.findByText('زهراء 4'));
  await fireEvent.press(await screen.findByRole('button', { name: chipName(C.whatsapp) }));
  await waitFor(() => expect(lastQuery().channel).toBeUndefined());
  expect(lastQuery().assignee).toBe(ZAHRA.build().id);
  expect(button(1)).toBeTruthy();
});

test('«مسح التصفية» puts the channel and the person back; the chips row goes', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await openSheet();
  await fireEvent.press(screen.getByRole('tab', { name: C.whatsapp }));
  await fireEvent.press(await screen.findByText('زهراء 4'));
  await fireEvent.press(screen.getByRole('button', { name: F.clear }));
  await waitFor(() => expect(screen.queryByTestId('filter-chips')).toBeNull());
  const allChannels = screen.getByRole('tab', { name: C.all });
  expect(allChannels.props.accessibilityState).toMatchObject({ selected: true });
  const wholeTeam = screen.getByRole('tab', { name: t.crm.inbox.screen.teamAll });
  expect(wholeTeam.props.accessibilityState).toMatchObject({ selected: true });
  expect(button(0)).toBeTruthy();
});

test('today’s list with nothing to filter or set: no filter button', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'sales', keys: ['inbox.read'] }));
  await screen.findByTestId('chats-list');
  expect(screen.queryByTestId('crm-filter-button')).toBeNull();
});

test('a teacher still filters her students’ chats by channel', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'teacher' }));
  await waitFor(() => expect(lastQuery().tab).toBe('students'));
  await openSheet();
  expect(screen.getByLabelText(t.crm.inbox.screen.channels)).toBeTruthy();
  expect(screen.queryByTestId('team-now')).toBeNull();
});

test('the header blocks keep their height and the list takes the rest', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  expect(await screen.findByTestId('crm-filters')).toHaveStyle({ flexGrow: 0, flexShrink: 0 });
  expect(screen.getByTestId('crm-list')).toHaveStyle({ flex: 1 });
});
