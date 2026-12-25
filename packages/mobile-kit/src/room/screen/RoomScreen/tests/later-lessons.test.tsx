import { act, screen, waitFor } from '@testing-library/react-native';
import { CREDS, fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { DeviceChoice } from '../../../model/device-memory.types';
import type { CamMicAnswer, MediaWish } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { ALL, comeBack, connected, mount, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const NO_CAM: CamMicAnswer = { mic: 'granted', cam: 'denied' };
const BOTH: MediaWish = { mic: true, cam: true };
const MIC_ONLY: MediaWish = { mic: true, cam: false };
let kept: DeviceChoice | null;
let lastLesson: Awaited<ReturnType<typeof mount>> | null;

beforeEach(() => {
  watchPhone();
  kept = null;
  lastLesson = null;
});

/** One lesson of a family on a phone that keeps its choice from the lesson before. */
async function lesson(check: CamMicAnswer, ask: CamMicAnswer = check): Promise<FakePlatform> {
  const p = fakePlatform(check, ask);
  p.devices.load.mockImplementation(async () => kept);
  p.devices.save.mockImplementation(async (choice: DeviceChoice) => {
    kept = choice;
  });
  await lastLesson?.unmount();
  lastLesson = await mount(p, { rememberChoice: true });
  return p;
}
const entersWith = (p: FakePlatform, wish: MediaWish) =>
  waitFor(() => expect(p.client.connect.mock.calls).toEqual([[CREDS, wish]]));

async function refusedOnce() {
  const p = await lesson(NO_CAM);
  await press(R.permission.allow);
  await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
  expect(kept).toEqual({ mic: true });
}

test('refused in the first lesson, allowed in the second: on there and in the third', async () => {
  await refusedOnce();
  const second = await lesson(NO_CAM, ALL);
  await press(R.permission.allow);
  await entersWith(second, BOTH);
  await entersWith(await lesson(ALL), BOTH);
  expect(kept).toEqual(BOTH);
});

test('refused again in the second lesson: still not chosen', async () => {
  await refusedOnce();
  await lesson(NO_CAM);
  await press(R.permission.allow);
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(kept).toEqual({ mic: true });
});

test('refused, then allowed outside the lesson: the preview asks once, no camera by itself', async () => {
  await refusedOnce();
  const second = await lesson(ALL);
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(second.client.connect).not.toHaveBeenCalled();
  await press(R.preview.join);
  await entersWith(second, BOTH);
  await entersWith(await lesson(ALL), BOTH);
});

test('still refused and skipped: straight in, and a rejoin opens no camera either', async () => {
  await refusedOnce();
  const p = await lesson(NO_CAM);
  await press(R.permission.skip);
  await entersWith(p, MIC_ONLY);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await connected(p, true);
  await act(async () => p.client.push({ status: 'dropped' }));
  p.client.connect.mockClear();
  await press(t.classroom.rejoin);
  await entersWith(p, MIC_ONLY);
});

test('turned off by hand: it stays off in the next lesson', async () => {
  const p = await lesson(ALL);
  await press(R.controls.camera);
  await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
  await entersWith(await lesson(ALL), MIC_ONLY);
});

test('kept off by hand: an «allow» for both does not turn it on', async () => {
  kept = MIC_ONLY;
  const p = await lesson(NO, ALL);
  await press(R.permission.allow);
  await entersWith(p, MIC_ONLY);
  expect(kept).toEqual(MIC_ONLY);
});

test('turned on by hand though the phone refuses: wanted in the next lesson', async () => {
  const p = await lesson(NO_CAM);
  await press(R.permission.skip);
  await press(R.controls.camera);
  await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
  expect(kept).toEqual(BOTH);
});

test('a camera kept on and refused this once is still kept on', async () => {
  kept = BOTH;
  const p = await lesson(NO_CAM);
  await press(R.permission.allow);
  await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
  expect(kept).toEqual(BOTH);
});

test('allowed while the room connects: that is kept too', async () => {
  const p = await lesson(NO_CAM);
  await press(R.permission.allow);
  let answer: (a: CamMicAnswer) => void = () => undefined;
  let connect: (turn: 'done') => void = () => undefined;
  p.media.ask.mockImplementation(() => new Promise((r) => (answer = r)));
  p.client.connect.mockImplementation(() => new Promise((r) => (connect = r)));
  await press(R.permission.allowCam);
  await press(R.preview.join);
  expect(kept).toEqual({ mic: true });
  await act(async () => answer(ALL));
  await act(async () => connect('done'));
  await waitFor(() => expect(kept).toEqual(BOTH));
});
