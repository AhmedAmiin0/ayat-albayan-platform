import { joinTracker } from '@ab/client-core';
import type * as Notifications from 'expo-notifications';
import {
  FOREGROUND,
  foregroundBehavior,
} from '@/core/push/useNotificationHandling/foreground-behavior';

const RING = '33333333-3333-4333-8333-333333333333';
const arrived = (title: string | null, data: unknown) =>
  ({ request: { content: { title, data } } }) as unknown as Notifications.Notification;
const quiet = { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false };

test('a data-only lesson call or its cancel draws no banner: the call screen rings instead', () => {
  const call = arrived(null, { kind: 'lesson_call', ringId: RING });
  expect(foregroundBehavior(call, 'teacher')).toMatchObject(quiet);
  const cancel = arrived(null, { kind: 'lesson_call_cancel', ringId: RING });
  expect(foregroundBehavior(cancel, 'teacher')).toMatchObject(quiet);
});

test('the fallback lesson call and every other push still show as before', () => {
  const fallback = arrived('أ. مريم يرنّ عليك', { kind: 'lesson_call' });
  expect(foregroundBehavior(fallback, 'teacher')).toBe(FOREGROUND);
  const message = arrived('رسالة', { kind: 'new_message' });
  expect(foregroundBehavior(message, 'admin')).toBe(FOREGROUND);
  expect(foregroundBehavior(arrived(null, {}), 'admin')).toBe(FOREGROUND);
});

const CHILD = '44444444-4444-4444-8444-444444444444';
const SIBLING = '55555555-5555-4555-8555-555555555555';
const family = (studentId: string) =>
  arrived('رسالة في محادثة سارة', { kind: 'channel_message', studentId });

test.each(['teacher', 'sales'] as const)(
  '%s: a family’s message is quiet over that very chat only',
  (tree) => {
    const chat = joinTracker({ audience: tree, studentId: CHILD });
    expect(foregroundBehavior(family(CHILD), tree)).toBe(FOREGROUND);
    chat(true);
    expect(foregroundBehavior(family(CHILD), tree)).toMatchObject(quiet);
    expect(foregroundBehavior(family(SIBLING), tree)).toBe(FOREGROUND);
    chat(false);
    expect(foregroundBehavior(family(CHILD), tree)).toBe(FOREGROUND);
  },
);
