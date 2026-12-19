import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { aCallPush } from '../../../../testing/lesson-call.builder';
import { defineLessonCallTask, LESSON_CALL_TASK, taskCallData } from '../call-task';
import { onCallData } from '../on-call-data';

jest.mock('expo-task-manager', () => ({ defineTask: jest.fn() }));
jest.mock('expo-notifications', () => ({ registerTaskAsync: jest.fn(async () => null) }));
jest.mock('../on-call-data', () => ({ onCallData: jest.fn(async () => undefined) }));

const link = () => 'x://room';
const payload = (data: unknown) => ({ notification: null, data });

test('defines the call task over the push data and registers it for notifications', async () => {
  defineLessonCallTask({ link });
  expect(Notifications.registerTaskAsync).toHaveBeenCalledWith(LESSON_CALL_TASK);
  const [name, body] = jest.mocked(TaskManager.defineTask).mock.calls[0] ?? [];
  expect(name).toBe(LESSON_CALL_TASK);
  const push = aCallPush();
  const info = { eventId: 'e', taskName: LESSON_CALL_TASK };
  const data = payload({ dataString: JSON.stringify(push) });
  await body?.({ data, error: null, executionInfo: info });
  expect(onCallData).toHaveBeenCalledWith(push, expect.objectContaining({ link }));
});

test('the push data comes from the payload’s JSON; anything else is null', () => {
  expect(taskCallData(payload({ dataString: '{"kind":"lesson_call"}' }))).toEqual({
    kind: 'lesson_call',
  });
  for (const bad of [payload({ dataString: '{oops' }), payload({}), null, 'x', { data: 1 }])
    expect(taskCallData(bad)).toBeNull();
});

test('a phone without the native module: registering fails quietly', () => {
  jest.mocked(Notifications.registerTaskAsync).mockRejectedValueOnce(new Error('unavailable'));
  expect(() => defineLessonCallTask({ link })).not.toThrow();
});
