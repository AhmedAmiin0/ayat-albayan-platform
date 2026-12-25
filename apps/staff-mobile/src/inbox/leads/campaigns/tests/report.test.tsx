import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { aBroadcast } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CampaignScreen } from '@/inbox/leads/campaigns';
import {
  answerCampaigns,
  campaignRequests,
  campaignsClient,
} from '@/inbox/leads/campaigns/testing/campaigns-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canDismiss: () => true, push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'b7100000-0000-4000-8000-000000000001' }),
}));

const C = t.crm.campaigns;
const moves = () => mockApi.writes().filter((r) => r.path.endsWith('/move'));

const openMenu = async () => {
  await fireEvent.press(await screen.findByTestId('campaign-menu'));
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('switch off: no report and no campaign read', async () => {
  answerCampaigns(mockApi, aBroadcast().running().build());
  await renderWithQuery(<CampaignScreen />, campaignsClient({ on: false }));
  expect(await screen.findByText(C.off)).toBeTruthy();
  expect(campaignRequests(mockApi)).toEqual([]);
});

test('the route id opens the campaign: its state and only the outcomes with a count', async () => {
  const running = aBroadcast().running().build();
  answerCampaigns(mockApi, running);
  await renderWithQuery(<CampaignScreen />, campaignsClient());
  expect(await screen.findByText(running.name)).toBeTruthy();
  expect(screen.getByText(C.states.running)).toBeTruthy();
  expect(screen.getByText(`${C.outcomes.sent}: 1`)).toBeTruthy();
  expect(screen.queryByText(`${C.outcomes.failed}: 0`)).toBeNull();
});

test('without inbox.read: counts only, said in words', async () => {
  answerCampaigns(mockApi, aBroadcast().running().build());
  await renderWithQuery(<CampaignScreen />, campaignsClient({ keys: ['broadcast.send'] }));
  expect(await screen.findByText(C.review.countsOnly)).toBeTruthy();
});

test('pause sends the move from the state seen, with its version', async () => {
  const running = aBroadcast().running().build();
  answerCampaigns(mockApi, running);
  await renderWithQuery(<CampaignScreen />, campaignsClient());
  await openMenu();
  await fireEvent.press(screen.getByText(C.actions.pause));
  await waitFor(() => expect(moves()).toHaveLength(1));
  expect(moves()[0]?.body).toEqual({ from: 'running', to: 'paused', version: running.version });
});

test('cancel asks first; nothing is moved until the person confirms', async () => {
  answerCampaigns(mockApi, aBroadcast().running().build());
  await renderWithQuery(<CampaignScreen />, campaignsClient());
  await openMenu();
  await fireEvent.press(screen.getByText(C.actions.cancel));
  expect(screen.getByText(C.actions.cancelConfirm)).toBeTruthy();
  expect(moves()).toEqual([]);
  await fireEvent.press(screen.getByText(C.actions.cancel));
  await waitFor(() => expect(moves()).toHaveLength(1));
  expect(moves()[0]?.body).toMatchObject({ to: 'cancelled' });
});

test('held: the reason in words and a resume move', async () => {
  answerCampaigns(mockApi, aBroadcast().held('fail_rate').build());
  await renderWithQuery(<CampaignScreen />, campaignsClient());
  const reason = C.held.replace('{reason}', C.holdReasons.fail_rate);
  expect(await screen.findByText(reason)).toBeTruthy();
  await openMenu();
  expect(screen.getByText(C.actions.resume)).toBeTruthy();
  expect(screen.queryByText(C.actions.pause)).toBeNull();
});

test('done: no menu at all', async () => {
  answerCampaigns(mockApi, aBroadcast().done().build());
  await renderWithQuery(<CampaignScreen />, campaignsClient());
  expect(await screen.findByText(C.states.done)).toBeTruthy();
  expect(screen.queryByTestId('campaign-menu')).toBeNull();
});

test('a failed read keeps the header with its way back', async () => {
  mockApi.onRead(async () => {
    throw new Error('offline');
  });
  await renderWithQuery(<CampaignScreen />, campaignsClient());
  expect(await screen.findByText(C.errors.load)).toBeTruthy();
  expect(screen.getByRole('header', { name: C.title })).toBeTruthy();
});
