import { act, screen } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MediaAnswer } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import { MIC_ONLY, NO_CAM } from './lessons-kit';
import { ALL, backInApp, connected, mount, NO, outOfApp, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const LONG = 5000;
const ALL_ON = { mic: true, cam: true };
let p: FakePlatform;
let answerMic: (a: MediaAnswer) => void;

beforeEach(() => {
  watchPhone();
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

const settle = (change: () => void) => act(async () => change());
const after = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const busy = () => screen.queryByRole('button', { name: R.mic.tryingSpoken, busy: true });

/** In the room, the phone's box open over it. */
async function boxOpen() {
  p = fakePlatform(NO);
  p.media.askMic.mockImplementation(() => new Promise((r) => (answerMic = r)));
  await mount(p);
  await press(R.permission.skip);
  await press(R.preview.join);
  await connected(p, false);
  await press(R.mic.allow);
  await settle(outOfApp);
  expect(busy()).toBeTruthy();
}

test('the answer never comes, but the check says allowed: the microphone comes on', async () => {
  await boxOpen();
  p.media.check.mockResolvedValue(ALL);
  await settle(backInApp);
  await after(LONG);
  expect(p.client.setMic.mock.calls).toEqual([[true]]);
});

test('no answer and still not allowed: the button works again, and asks again', async () => {
  await boxOpen();
  await settle(backInApp);
  await after(LONG);
  expect(busy()).toBeNull();
  expect(screen.getByTestId('room-mic-denied')).toBeTruthy();
  await press(R.mic.allow);
  expect(p.media.askMic).toHaveBeenCalledTimes(2);
});

test('the box still open, however long: no second question', async () => {
  await boxOpen();
  await after(LONG);
  await press(R.controls.mute);
  await settle(backInApp);
  await settle(outOfApp);
  await after(LONG);
  await press(R.controls.mute);
  expect(p.media.askMic).toHaveBeenCalledTimes(1);
});

test('the answer a moment after the return counts', async () => {
  await boxOpen();
  await settle(backInApp);
  await after(200);
  expect(busy()).toBeTruthy();
  await settle(() => answerMic('granted'));
  expect(p.client.setMic.mock.calls).toEqual([[true]]);
});

test('an answer after the wait was given up still reaches the card', async () => {
  await boxOpen();
  await settle(backInApp);
  await after(LONG);
  await settle(() => answerMic('blocked'));
  expect(screen.getByTestId('room-mic-blocked')).toBeTruthy();
  expect(screen.getByRole('button', { name: R.permission.openSettings })).toBeTruthy();
});

test('a question put after the return is not the one that is given up', async () => {
  p = fakePlatform(NO);
  p.media.askMic.mockImplementation(() => new Promise(() => undefined));
  await mount(p);
  await press(R.permission.skip);
  await press(R.preview.join);
  await connected(p, false);
  await settle(outOfApp);
  await settle(backInApp);
  await press(R.mic.allow);
  await after(LONG);
  expect(busy()).toBeTruthy();
});

test('already allowed: the phone is asked nothing', async () => {
  p = fakePlatform();
  await mount(p);
  await press(R.preview.join);
  await connected(p, false);
  await press(R.controls.mute);
  expect(p.media.askMic).not.toHaveBeenCalled();
  expect(p.client.setMic.mock.calls).toEqual([[true]]);
});

test.each([
  ['never chosen', { mic: true }],
  ['kept on', ALL_ON],
])('skipped while its lost answer waits, camera %s: the preview waits', async (_, kept) => {
  p = fakePlatform(NO);
  p.devices.load.mockResolvedValue(kept);
  p.media.ask.mockImplementation(() => new Promise(() => undefined));
  await mount(p, { rememberChoice: true });
  await press(R.permission.allow);
  await settle(outOfApp);
  p.media.check.mockResolvedValue(ALL);
  await settle(backInApp);
  await press(R.permission.skip);
  await after(LONG);
  expect(screen.getByTestId('room-preview')).toBeTruthy();
  expect(p.client.connect).not.toHaveBeenCalled();
  expect(p.devices.save).not.toHaveBeenCalled();
});

test.each([
  { allows: 'the camera', before: { ...ALL, cam: 'denied' }, after: ALL, kept: ALL_ON },
  { allows: 'the microphone', before: NO, after: NO_CAM, kept: MIC_ONLY },
] as const)(
  '$allows allowed in the settings, then «continue without»: the join waits',
  async (at) => {
    p = fakePlatform(at.before);
    p.devices.load.mockResolvedValue(at.kept);
    await mount(p, { rememberChoice: true });
    p.media.check.mockResolvedValue(at.after);
    await settle(outOfApp);
    await settle(backInApp);
    await press(R.permission.skip);
    expect(screen.getByTestId('room-preview')).toBeTruthy();
    expect(p.client.connect).not.toHaveBeenCalled();
    await press(R.preview.join);
    expect(p.client.connect.mock.calls[0]?.[1]).toEqual(at.kept);
  },
);
