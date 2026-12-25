import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { aBroadcast } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CampaignsScreen } from '@/inbox/leads/campaigns';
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
  useLocalSearchParams: () => ({}),
}));

const C = t.crm.campaigns;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('switch off: no list and no campaign read', async () => {
  answerCampaigns(mockApi);
  await renderWithQuery(<CampaignsScreen />, campaignsClient({ on: false }));
  expect(await screen.findByText(C.off)).toBeTruthy();
  expect(screen.queryByTestId('campaigns-list')).toBeNull();
  expect(campaignRequests(mockApi)).toEqual([]);
});

test.each(['sales', 'assistant', 'teacher'] as const)(
  'switch on, %s with every key: nothing shows, no campaign read',
  async (role) => {
    answerCampaigns(mockApi);
    await renderWithQuery(<CampaignsScreen />, campaignsClient({ role, keys: ['broadcast.send'] }));
    expect(await screen.findByText(C.off)).toBeTruthy();
    expect(campaignRequests(mockApi)).toEqual([]);
  },
);

test('an admin without broadcast.send: nothing shows, no campaign read', async () => {
  answerCampaigns(mockApi);
  await renderWithQuery(<CampaignsScreen />, campaignsClient({ keys: ['inbox.read'] }));
  expect(await screen.findByText(C.off)).toBeTruthy();
  expect(campaignRequests(mockApi)).toEqual([]);
});

test('an admin sees each campaign with its state and opens it', async () => {
  const running = aBroadcast().running().build();
  answerCampaigns(mockApi, running);
  await renderWithQuery(<CampaignsScreen />, campaignsClient());
  expect(await screen.findByText(running.name)).toBeTruthy();
  expect(screen.getByText(C.states.running)).toBeTruthy();
  await fireEvent.press(screen.getByText(running.name));
  expect(router.push).toHaveBeenCalledWith(`/more/campaigns/${running.id}`);
});

test('no campaign yet: the empty state', async () => {
  answerCampaigns(mockApi);
  mockApi.answer('GET', '/crm/broadcasts', {
    items: [],
    next_cursor: null,
    today: { rows: 0, cap: 250, room: 250 },
    server_now: aBroadcast().build().server_now,
  });
  await renderWithQuery(<CampaignsScreen />, campaignsClient());
  expect(await screen.findByText(C.empty.title)).toBeTruthy();
});

test('a failed read: the error state with a retry', async () => {
  mockApi.onRead(async () => {
    throw new Error('offline');
  });
  await renderWithQuery(<CampaignsScreen />, campaignsClient());
  expect(await screen.findByText(C.errors.load)).toBeTruthy();
});
