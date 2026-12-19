import {
  aCallPush,
  fakePort,
  LESSON_ID,
  RING_ID,
} from '../../../../testing/lesson-call.builder';
import { forgetRings } from '../seen-rings';
import { onCallData } from '../on-call-data';
import type { CallDeps } from '../signal.types';

const link = jest.fn(() => `ayatalbayan://room/lesson/${LESSON_ID}`);
const viewer = { scheme: 'dark', locale: 'ar', timeZone: 'Africa/Cairo' } as const;
const depsWith = (port = fakePort()): CallDeps & { port: typeof port } => ({
  port,
  link,
  viewer: async () => viewer,
  apiUrl: () => 'https://api.example.test/',
});

beforeEach(() => forgetRings());

test('a lesson_call shows the call with the app’s deep link, the routes and the viewer', async () => {
  const deps = depsWith();
  await onCallData(aCallPush(), deps);
  expect(link).toHaveBeenCalledWith(expect.objectContaining({ lessonId: LESSON_ID }));
  expect(deps.port.show).toHaveBeenCalledWith(
    expect.objectContaining({
      ringId: RING_ID,
      url: `ayatalbayan://room/lesson/${LESSON_ID}`,
      declineUrl: `https://api.example.test/public/lesson-rings/${RING_ID}/decline`,
      answerUrl: `https://api.example.test/public/lesson-rings/${RING_ID}/answer`,
      token: 't'.repeat(43),
      callerName: 'أ. مريم',
      ringSeconds: 30,
      props: expect.objectContaining({ scheme: 'dark', locale: 'ar', timeZone: 'Africa/Cairo' }),
    }),
  );
});

test('a lesson_call_cancel stops the ring', async () => {
  const deps = depsWith();
  await onCallData({ kind: 'lesson_call_cancel', ringId: RING_ID }, deps);
  expect(deps.port.cancel).toHaveBeenCalledWith(RING_ID);
  expect(deps.port.show).not.toHaveBeenCalled();
});

test('other kinds and bad data are ignored', async () => {
  const deps = depsWith();
  const bad = [
    { kind: 'lesson_attend_ring', ringId: RING_ID },
    aCallPush({ ringId: 'not-a-uuid' }),
    aCallPush({ token: '' }),
    { kind: 'lesson_call_cancel' },
    null,
    'lesson_call',
    undefined,
  ];
  for (const data of bad) await onCallData(data, deps);
  expect(deps.port.show).not.toHaveBeenCalled();
  expect(deps.port.cancel).not.toHaveBeenCalled();
});

test('the same ring twice (task and foreground listener, or a resend) shows once', async () => {
  const deps = depsWith();
  await onCallData(aCallPush(), deps);
  await onCallData(aCallPush(), deps);
  expect(deps.port.show).toHaveBeenCalledTimes(1);
});

test('a cancel that overtook its ring: the late ring never shows', async () => {
  const deps = depsWith();
  await onCallData({ kind: 'lesson_call_cancel', ringId: RING_ID }, deps);
  await onCallData(aCallPush(), deps);
  expect(deps.port.show).not.toHaveBeenCalled();
});
