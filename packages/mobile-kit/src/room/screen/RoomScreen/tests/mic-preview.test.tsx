import { act, screen } from '@testing-library/react-native';
import { CREDS, fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { ALL, allow, backInApp, BLOCKED, comeBack, mount, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const CAM_ONLY: CamMicAnswer = { mic: 'denied', cam: 'granted' };
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
});

test('blocked: the preview shows the mic off and the settings, also after a resume', async () => {
  p = fakePlatform(NO, BLOCKED);
  await allow(p);
  expect(await screen.findByTestId('room-notice-mic-blocked')).toBeTruthy();
  expect(screen.getByRole('button', { name: R.controls.mute, selected: true })).toBeTruthy();
  await comeBack();
  expect(screen.getByRole('button', { name: R.permission.openSettings })).toBeTruthy();
  await press(R.controls.mute);
  expect(p.media.askMic).toHaveBeenCalledTimes(1);
});

test('only the camera blocked: its settings button also stays after a resume', async () => {
  p = fakePlatform(NO, { mic: 'granted', cam: 'blocked' });
  await allow(p);
  p.media.check.mockResolvedValue({ mic: 'granted', cam: 'denied' });
  await comeBack();
  expect(screen.getByTestId('room-notice-cam-blocked')).toBeTruthy();
});

test('«كتم» in an allowed preview: off, then on again, and it asks the phone nothing', async () => {
  await mount(p);
  await press(R.controls.mute);
  expect(screen.getByRole('button', { name: R.controls.mute, selected: true })).toBeTruthy();
  await press(R.controls.mute);
  expect(screen.getByRole('button', { name: R.controls.mute, selected: false })).toBeTruthy();
  expect(p.media.askMic).not.toHaveBeenCalled();
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: true, cam: true });
});

test("the dialog's own resume is read before the screen shows blocked: still the settings", async () => {
  p = fakePlatform(NO);
  let answer: (a: CamMicAnswer) => void = () => undefined;
  p.media.ask.mockImplementation(() => new Promise((r) => (answer = r)));
  await allow(p);
  p.media.check.mockResolvedValue(CAM_ONLY);
  await act(async () => {
    answer(BLOCKED);
    backInApp();
  });
  expect(screen.getByTestId('room-notice-mic-blocked')).toBeTruthy();
});

test('skipped, then «كتم» in the preview: the phone asks, and joining has the mic on', async () => {
  p = fakePlatform(NO, { mic: 'granted', cam: 'denied' });
  await mount(p);
  await press(R.permission.skip);
  expect(await screen.findByTestId('room-notice-both-denied')).toBeTruthy();
  await press(R.controls.mute);
  expect(p.media.askMic).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId('room-notice-both-denied')).toBeNull();
  expect(screen.getByTestId('room-notice-cam-denied')).toBeTruthy();
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: true, cam: false });
});

test('the mic allowed after the camera: no notice left, the camera stays on', async () => {
  p = fakePlatform(CAM_ONLY, CAM_ONLY);
  await allow(p);
  p.media.askMic.mockResolvedValue('granted');
  await press(R.mic.allow);
  expect(screen.queryByTestId(/^room-notice-/)).toBeNull();
  expect(screen.getByTestId('preview-cam-1')).toBeTruthy();
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: true, cam: true });
});

test('a kept choice never joins once the preview asked for the mic: «انضم» does', async () => {
  p = fakePlatform(NO, CAM_ONLY);
  p.devices.load.mockResolvedValue({ mic: false, cam: true });
  await allow(p, { rememberChoice: true });
  p.media.askMic.mockResolvedValue('granted');
  await press(R.mic.allow);
  expect(p.client.connect).not.toHaveBeenCalled();
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: true, cam: true });
});

test('a camera turned off before allowing the mic stays off', async () => {
  p = fakePlatform(NO, CAM_ONLY);
  p.devices.load.mockResolvedValue({ mic: true, cam: true });
  await allow(p, { rememberChoice: true });
  await press(R.controls.camera);
  p.media.askMic.mockResolvedValue('granted');
  await press(R.mic.allow);
  expect(p.client.connect).not.toHaveBeenCalled();
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: true, cam: false });
});

test('a kept choice waits for «انضم» after the settings too', async () => {
  p = fakePlatform(NO, BLOCKED);
  p.devices.load.mockResolvedValue({ mic: false, cam: true });
  await allow(p, { rememberChoice: true });
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  expect(p.client.connect).not.toHaveBeenCalled();
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: true, cam: true });
});
