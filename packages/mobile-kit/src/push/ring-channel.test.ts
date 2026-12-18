import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { t } from '../lib/i18n/i18n';
import {
  ATTEND_CATEGORY,
  ATTEND_NO,
  ATTEND_YES,
  dismissAttendTap,
  ensureAttendCategory,
  ensureRingChannel,
  RING_CHANNEL,
} from './ring-channel';

jest.mock('expo-notifications', () => ({
  setNotificationChannelAsync: jest.fn(),
  getNotificationChannelAsync: jest.fn(),
  setNotificationCategoryAsync: jest.fn(),
  dismissNotificationAsync: jest.fn(),
  AndroidImportance: { MAX: 5 },
  AndroidAudioUsage: { ALARM: 4, NOTIFICATION_RINGTONE: 6 },
  AndroidAudioContentType: { SONIFICATION: 4 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
}));

const setChannel = jest.mocked(Notifications.setNotificationChannelAsync);
const getChannel = jest.mocked(Notifications.getNotificationChannelAsync);
const setCategory = jest.mocked(Notifications.setNotificationCategoryAsync);
const dismiss = jest.mocked(Notifications.dismissNotificationAsync);
const onAndroid = (yes: boolean) =>
  jest.replaceProperty(Platform, 'OS', yes ? 'android' : 'ios');

const OPENS = { opensAppToForeground: true };

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

test('Android: a loud ring, hard but short buzzes, that silent mode and DND mute (docs/76 §4)', async () => {
  onAndroid(true);
  getChannel.mockResolvedValue({ id: RING_CHANNEL } as Notifications.NotificationChannel);
  expect(await ensureRingChannel()).toBe(true);
  const [id, input] = setChannel.mock.calls[0] ?? [];
  expect(id).toBe('lesson_ring');
  expect(input).toMatchObject({
    name: t.mobile.ringChannel,
    importance: 5,
    sound: 'default',
    bypassDnd: false,
    enableVibrate: true,
    lockscreenVisibility: 1,
    audioAttributes: { usage: 6 },
  });
  const pattern = input?.vibrationPattern ?? [];
  const buzzes = pattern.filter((_, i) => i % 2 === 1);
  expect(buzzes.length).toBeGreaterThanOrEqual(3);
  expect(Math.min(...buzzes)).toBeGreaterThanOrEqual(500);
  expect(pattern.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(2500);
});

test('the channel is reported only once the phone has it', async () => {
  onAndroid(true);
  getChannel.mockResolvedValue(null);
  expect(await ensureRingChannel()).toBe(false);
  setChannel.mockRejectedValueOnce(new Error('no'));
  expect(await ensureRingChannel()).toBe(false);
});

test('iOS (no ringing there): no channel, nothing reported', async () => {
  onAndroid(false);
  expect(await ensureRingChannel()).toBe(false);
  expect(setChannel).not.toHaveBeenCalled();
});

test('the attend buttons both open the app; a failure is swallowed', async () => {
  await ensureAttendCategory();
  expect(setCategory).toHaveBeenCalledWith(ATTEND_CATEGORY, [
    { identifier: ATTEND_YES, buttonTitle: t.mobile.attendYes, options: OPENS },
    { identifier: ATTEND_NO, buttonTitle: t.mobile.attendNo, options: OPENS },
  ]);
  expect([ATTEND_CATEGORY, ATTEND_YES, ATTEND_NO]).toEqual(['lesson_attend', 'attend_yes', 'attend_no']);
  setCategory.mockRejectedValueOnce(new Error('no'));
  await expect(ensureAttendCategory()).resolves.toBeUndefined();
});

test('a button tap takes its banner away (Android keeps it); the body tap or a failure does not throw', async () => {
  const tapped = (actionIdentifier: string) =>
    ({ actionIdentifier, notification: { request: { identifier: 'n-1' } } }) as Notifications.NotificationResponse;
  await dismissAttendTap(tapped(ATTEND_YES));
  await dismissAttendTap(tapped(ATTEND_NO));
  expect(dismiss.mock.calls).toEqual([['n-1'], ['n-1']]);
  dismiss.mockClear();
  await dismissAttendTap(tapped('expo.modules.notifications.actions.DEFAULT'));
  await dismissAttendTap(null);
  expect(dismiss).not.toHaveBeenCalled();
  dismiss.mockRejectedValueOnce(new Error('gone'));
  await expect(dismissAttendTap(tapped(ATTEND_YES))).resolves.toBeUndefined();
});
