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

const ZAHRA = aTeamPerson().as({ id: 'b1000000-0000-4000-8000-0000000000b1', name: 'زهراء' });
const LAYLA = aTeamPerson().as({ id: 'b1000000-0000-4000-8000-0000000000b2', name: 'ليلى' });
const TEAM = teamOf({
  people: [ZAHRA.withOpen(4).build(), LAYLA.withOpen(1).offline().build()],
  unassigned: 3,
  oldest_unanswered_at: '2026-12-18T06:47:30.000Z',
});
const lastQuery = () => queryOf(listPaths(crmRequests(mockApi).map((r) => r.path)).at(-1) ?? '');

beforeEach(() => {
  mockApi.reset();
  answerCrm(mockApi, { team: TEAM });
});

test('«الفريق الآن»: each person with open chats, the unassigned count and the oldest wait', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  const oldest = t.crm.inbox.team.oldestUnanswered.replace('{minutes}', '12');
  expect(await screen.findByText(`${t.crm.inbox.team.title} · ${oldest}`)).toBeTruthy();
  expect(screen.getByText('زهراء 4')).toBeTruthy();
  expect(screen.getByText('ليلى 1')).toBeTruthy();
  expect(screen.getByText(`${t.crm.inbox.tabs.unassigned} 3`)).toBeTruthy();
});

test('a person filters the whole set by them; «غير مسندة» opens the unassigned tab', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await fireEvent.press(await screen.findByText('زهراء 4'));
  await waitFor(() =>
    expect(lastQuery()).toMatchObject({ tab: 'all', assignee: ZAHRA.build().id }),
  );
  await fireEvent.press(screen.getByText(`${t.crm.inbox.tabs.unassigned} 3`));
  await waitFor(() => expect(lastQuery().tab).toBe('unassigned'));
  expect(lastQuery().assignee).toBeUndefined();
});

test('no unanswered message: no wait line', async () => {
  answerCrm(mockApi, { team: teamOf() });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  expect(await screen.findByText(t.crm.inbox.team.title)).toBeTruthy();
});

test('sales never see the strip nor ask for the team', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'sales' }));
  await waitFor(() => expect(lastQuery().tab).toBe('mine'));
  expect(screen.queryByTestId('team-now')).toBeNull();
  expect(crmRequests(mockApi).some((r) => r.path.startsWith('/crm/inbox/team'))).toBe(false);
});

test('under the header, as the board: the channels, then the tabs, then the team strip', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  const team = await screen.findByTestId('team-now');
  type Node = typeof team;
  const flat = (node: Node): Node[] => [
    node,
    ...node.children.flatMap((c) => (typeof c === 'string' ? [] : flat(c))),
  ];
  const order = flat(screen.getByTestId('crm-filters'));
  const at = (node: Node) => order.indexOf(node);
  const channels = screen.getByLabelText(t.crm.inbox.screen.channels);
  const tabs = screen.getByLabelText(t.crm.inbox.screen.listLabel);
  expect(at(channels)).toBeGreaterThan(-1);
  expect(at(channels)).toBeLessThan(at(tabs));
  expect(at(tabs)).toBeLessThan(at(team));
});
