import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerPush } from './registerPush';
import { WORDS } from './push-words.fixture';
import { lessonCallPort } from './lesson-call/lesson-call.registry';
import { noopLessonCall } from './lesson-call/lesson-call.noop.adapter';
import { bySend, mockCall } from '@ab/testing/mock-call';

// docs/79 §3: the phone says it can draw the call screen and whether Android lets it go full
// screen, so the API sends the data-only call only where it rings.
const TOKEN = 'ExponentPushToken[x]';
const mockApiSend = jest.fn(async () => ({ deviceKey: 'k'.repeat(43) }));
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...(args as []))));
jest.mock('./live-session', () => ({ hasLiveSession: jest.fn(async () => true) }));
jest.mock('./ring-channel', () => ({
  ensureRingChannel: jest.fn(async () => false),
  ensureAttendCategory: jest.fn(async () => undefined),
}));
jest.mock('./lesson-call/lesson-call.registry', () => ({ lessonCallPort: jest.fn() }));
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

const withCall = (fullScreenOk: boolean) =>
  jest.mocked(lessonCallPort).mockReturnValue({
    ...noopLessonCall,
    available: true,
    canFullScreen: async () => fullScreenOk,
  });

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(lessonCallPort).mockReturnValue(noopLessonCall);
  await AsyncStorage.clear();
});

test('a build with the call module: PUT says callScreen, and the full-screen answer', async () => {
  withCall(true);
  await registerPush(WORDS);
  expect(mockApiSend).toHaveBeenCalledWith('PUT', '/me/push-tokens', {
    token: TOKEN,
    devicePushToken: 'fcm-token-1',
    callScreen: true,
    fullScreenOk: true,
  });
});

test('Android 14+ with full-screen intents off: callScreen true, fullScreenOk false', async () => {
  withCall(false);
  await registerPush(WORDS);
  expect(mockApiSend).toHaveBeenCalledWith(
    'PUT',
    '/me/push-tokens',
    expect.objectContaining({ callScreen: true, fullScreenOk: false }),
  );
});

test('no module (iOS, an older build): the PUT says nothing of the call screen', async () => {
  await registerPush(WORDS);
  expect(mockApiSend).toHaveBeenCalledWith('PUT', '/me/push-tokens', {
    token: TOKEN,
    devicePushToken: 'fcm-token-1',
  });
});
