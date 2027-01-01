import { screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import {
  BOTH,
  entersWith,
  lesson,
  MIC_ONLY,
  NO_CAM,
  phone,
  refusedOnce,
  newPhone,
} from './lessons-kit';
import { ALL, NO, press } from './mic-kit';

const R = t.mobileRoom;

beforeEach(newPhone);

test('refused in the first lesson, allowed in the second: on there and in the third', async () => {
  await refusedOnce();
  const second = await lesson(NO_CAM, ALL);
  await press(R.permission.allow);
  await entersWith(second, BOTH);
  await entersWith(await lesson(ALL), BOTH);
  expect(phone.kept).toEqual(BOTH);
});

test('refused again in the second lesson: still not chosen', async () => {
  await refusedOnce();
  await lesson(NO_CAM);
  await press(R.permission.allow);
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(phone.kept).toEqual({ mic: true });
});

test('refused, then allowed outside the lesson: the preview shows once more', async () => {
  await refusedOnce();
  const second = await lesson(ALL);
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(second.client.connect).not.toHaveBeenCalled();
  await press(R.preview.join);
  await entersWith(second, BOTH);
  await entersWith(await lesson(ALL), BOTH);
});

test('turned off by hand: it stays off in the next lesson', async () => {
  const p = await lesson(ALL);
  await press(R.controls.camera);
  await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
  await entersWith(await lesson(ALL), MIC_ONLY);
});

test.each([
  ['the camera, then the microphone', [R.controls.camera, R.controls.mute]],
  ['the microphone, then the camera', [R.controls.mute, R.controls.camera]],
])('both turned off by hand, %s: both stay off in the next lesson', async (_, presses) => {
  phone.kept = { mic: true };
  const p = await lesson(ALL);
  for (const name of presses) await press(name);
  await press(R.preview.join);
  await entersWith(p, { mic: false, cam: false });
  await entersWith(await lesson(ALL), { mic: false, cam: false });
});

test('kept off by hand: an «allow» for both does not turn it on', async () => {
  phone.kept = MIC_ONLY;
  const p = await lesson(NO, ALL);
  await press(R.permission.allow);
  await entersWith(p, MIC_ONLY);
  expect(phone.kept).toEqual(MIC_ONLY);
});

test('turned on by hand though the phone refuses: wanted in the next lesson', async () => {
  const p = await lesson(NO_CAM);
  await press(R.permission.skip);
  await press(R.controls.camera);
  await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
  expect(phone.kept).toEqual(BOTH);
});

test('a camera kept on and refused this once is still kept on', async () => {
  phone.kept = BOTH;
  const p = await lesson(NO_CAM);
  await press(R.permission.allow);
  await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
  expect(phone.kept).toEqual(BOTH);
});

test('«allow and continue» asks for both by its words, so it chooses both and goes in', async () => {
  phone.kept = { mic: true };
  const p = await lesson({ mic: 'denied', cam: 'granted' }, ALL);
  await press(R.permission.allow);
  await entersWith(p, BOTH);
  expect(phone.kept).toEqual(BOTH);
});
