import type * as Notifications from 'expo-notifications';
import { FOREGROUND, foregroundBehavior } from '@/core/push/useNotificationHandling/foreground-behavior';

const RING = '33333333-3333-4333-8333-333333333333';
const arrived = (title: string | null, data: unknown) =>
  ({ request: { content: { title, data } } }) as unknown as Notifications.Notification;
const quiet = { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false };

test('a data-only lesson call or its cancel draws no banner: the call screen rings instead', () => {
  const call = arrived(null, { kind: 'lesson_call', ringId: RING });
  expect(foregroundBehavior(call)).toMatchObject(quiet);
  const cancel = arrived(null, { kind: 'lesson_call_cancel', ringId: RING });
  expect(foregroundBehavior(cancel)).toMatchObject(quiet);
});

test('the fallback lesson call and every other push still show as before', () => {
  const fallback = arrived('أ. مريم يرنّ عليك', { kind: 'lesson_call' });
  expect(foregroundBehavior(fallback)).toBe(FOREGROUND);
  expect(foregroundBehavior(arrived('رسالة', { kind: 'new_message' }))).toBe(FOREGROUND);
  expect(foregroundBehavior(arrived(null, {}))).toBe(FOREGROUND);
});
