import { screen } from '@testing-library/react-native';
import type * as Room from '@ab/mobile-kit/room';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { FamilyMeetingRoute } from '@/room';

type ScreenProps = Parameters<typeof Room.RoomScreen>[0];

const S = '11111111-1111-4111-8111-111111111111';
const M = '33333333-3333-4333-8333-333333333333';
const mockParams = jest.fn((): Record<string, string> => ({ id: M, student: S }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => false, push: jest.fn() },
  useLocalSearchParams: () => mockParams(),
  useNavigation: () => ({ addListener: jest.fn() }),
}));
jest.mock('@ab/mobile-kit/lib/clock/phone-tz', () => ({ phoneTz: () => 'Asia/Tokyo' }));
const mockScreen = jest.fn((_props: ScreenProps) => null);
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual<typeof Room>('@ab/mobile-kit/room'),
  useNativeRoom: () => ({ isPending: false, data: { name: 'livekit' } }),
  RoomScreen: (props: ScreenProps) => mockScreen(props),
}));

beforeEach(() => jest.clearAllMocks());

test('a checked link: the kit’s room for this meeting', async () => {
  await renderWithQuery(<FamilyMeetingRoute />, freshQueryClient());
  expect(mockScreen.mock.lastCall?.[0].target).toEqual({ kind: 'meeting', id: M });
  expect(mockScreen.mock.lastCall?.[0].tz).toBe('Asia/Tokyo');
});

test('a bad link: the notice, no room', async () => {
  mockParams.mockReturnValueOnce({ id: 'x', student: S });
  await renderWithQuery(<FamilyMeetingRoute />, freshQueryClient());
  expect(screen.getByTestId('room-unavailable')).toBeTruthy();
  expect(mockScreen).not.toHaveBeenCalled();
});
