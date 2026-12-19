import * as Notifications from 'expo-notifications';
import { renderHook } from '@testing-library/react-native';
import { aCallPush, RING_ID } from '../../../../testing/lesson-call.builder';
import { isCallPush, isSilentCall } from '../call-kinds';
import { useLessonCallForeground } from '../use-lesson-call-foreground';
import { onCallData } from '../../signal/on-call-data';

jest.mock('../../signal/on-call-data', () => ({ onCallData: jest.fn(async () => undefined) }));
jest.mock('expo-notifications', () => ({ addNotificationReceivedListener: jest.fn() }));

const content = (title: string | null, data: unknown) => ({ title, data });
const cancel = { kind: 'lesson_call_cancel', ringId: RING_ID };

test('a data-only call or its cancel is silent; the titled fallback call is not', () => {
  expect(isSilentCall(content(null, aCallPush()))).toBe(true);
  expect(isSilentCall(content(null, cancel))).toBe(true);
  expect(isSilentCall(content('أ. مريم يرنّ عليك', aCallPush()))).toBe(false);
  expect(isSilentCall(content(null, { kind: 'lesson_attend_ring' }))).toBe(false);
  expect(isSilentCall(content(null, null))).toBe(false);
});

test('a call push is one of kind lesson_call', () => {
  expect(isCallPush(aCallPush())).toBe(true);
  for (const other of [cancel, { kind: 'lesson_starting' }, null, 'lesson_call'])
    expect(isCallPush(other)).toBe(false);
});

test('in the foreground a received call push goes to the same handler; unmount stops it', async () => {
  const remove = jest.fn();
  jest.mocked(Notifications.addNotificationReceivedListener).mockReturnValue({ remove });
  const link = () => 'x://room';
  const { unmount } = await renderHook(() => useLessonCallForeground(link));
  const listener = jest.mocked(Notifications.addNotificationReceivedListener).mock.calls[0]?.[0];
  const push = aCallPush();
  listener?.({ request: { content: { data: push } } } as never);
  expect(onCallData).toHaveBeenCalledWith(push, expect.objectContaining({ link }));
  await unmount();
  expect(remove).toHaveBeenCalled();
});
