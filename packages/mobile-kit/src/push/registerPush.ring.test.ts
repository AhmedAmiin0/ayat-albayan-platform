import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { registerPush } from './registerPush';
import { WORDS } from './push-words.fixture';
import { ensureAttendCategory, ensureRingChannel } from './ring-channel';
import { bySend, mockCall } from '@ab/testing/mock-call';

// docs/76 §5: the phone tells the API it has the ring channel, so a ring names it only there.
const TOKEN = 'ExponentPushToken[x]';
const mockApiSend = jest.fn(async () => ({ deviceKey: 'k'.repeat(43) }));
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...(args as []))));
jest.mock('./live-session', () => ({ hasLiveSession: jest.fn(async () => true) }));
jest.mock('./ring-channel', () => ({
  ensureRingChannel: jest.fn(async () => false),
  ensureAttendCategory: jest.fn(async () => undefined),
}));
jest.mock('expo-device', () => ({ __esModule: true, isDevice: true }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'proj-1' } } } },
}));
jest.mock('expo-notifications', () => ({
  getExpoPushTokenAsync: jest.fn(async () => ({ type: 'expo', data: 'ExponentPushToken[x]' })),
  getDevicePushTokenAsync: jest.fn(async () => ({ type: 'android', data: 'fcm-token-1' })),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('./permission', () => ({ ensurePushPermission: jest.fn(async () => true) }));
jest.mock('../lib/http/api', () => ({
  ...jest.requireActual('../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

test('the channel exists: PUT says ringChannel true; the buttons are set before the token', async () => {
  jest.mocked(ensureRingChannel).mockResolvedValueOnce(true);
  await registerPush(WORDS);
  expect(mockApiSend).toHaveBeenCalledWith('PUT', '/me/push-tokens', { token: TOKEN, devicePushToken: 'fcm-token-1', ringChannel: true });
  const category = jest.mocked(ensureAttendCategory).mock.invocationCallOrder[0] ?? 0;
  const token = jest.mocked(Notifications.getExpoPushTokenAsync).mock.invocationCallOrder[0] ?? 0;
  expect(category).toBeLessThan(token);
});

test('no channel (iOS, or not made): the PUT says nothing of it', async () => {
  await registerPush(WORDS);
  expect(mockApiSend).toHaveBeenCalledWith('PUT', '/me/push-tokens', {
    token: TOKEN,
    devicePushToken: 'fcm-token-1',
  });
});
