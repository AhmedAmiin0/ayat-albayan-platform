import { act, screen } from '@testing-library/react-native';
import { CREDS, fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { CamMicAnswer } from '../../../model/room-types';
import type { JoinTurns, MediaAnswer } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import { ALL, allow, connected, join, micWent, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const NO_MIC: CamMicAnswer = { mic: 'denied', cam: 'granted' };
const NO_CAM: CamMicAnswer = { mic: 'granted', cam: 'denied' };
let p: FakePlatform;
let answerMic: (a: MediaAnswer) => void;
let answerBoth: (a: CamMicAnswer) => void;
let connectedWith: (turns: JoinTurns) => void;

beforeEach(watchPhone);

/** The preview on a phone that refused `answer`; its next question and the connection both wait. */
async function waiting(answer: CamMicAnswer) {
  p = fakePlatform(NO, answer);
  await allow(p);
  p.media.askMic.mockImplementation(() => new Promise((r) => (answerMic = r)));
  p.media.ask.mockClear();
  p.media.ask.mockImplementation(() => new Promise((r) => (answerBoth = r)));
  p.client.connect.mockImplementation(() => new Promise((r) => (connectedWith = r)));
}

test('the microphone allowed while the room connects: it comes on, with no notice', async () => {
  await waiting(NO_MIC);
  await press(R.mic.allow);
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: false, cam: true });
  await act(async () => answerMic('granted'));
  await act(async () => connectedWith(micWent('done')));
  expect(p.client.setMic.mock.calls).toEqual([[true]]);
  expect(p.client.setCamera).not.toHaveBeenCalled();
  expect(screen.queryByTestId(/^room-mic-/)).toBeNull();
  expect(p.reportMicOff).not.toHaveBeenCalled();
});

test('the camera allowed while the room connects: it comes on, the microphone is left', async () => {
  await waiting(NO_CAM);
  await press(R.permission.allowCam);
  await press(R.preview.join);
  await act(async () => answerBoth(ALL));
  await act(async () => connectedWith(micWent('done')));
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
  expect(p.client.setMic).not.toHaveBeenCalled();
  await connected(p, true);
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  expect(
    await screen.findByRole('button', { name: R.controls.camera, selected: true }),
  ).toBeTruthy();
});

test('allowed while connecting, but the room closed meanwhile: no microphone, no report', async () => {
  await waiting(NO_MIC);
  await press(R.mic.allow);
  await press(R.preview.join);
  await act(async () => answerMic('granted'));
  p.client.setMic.mockImplementation(async () => {
    p.client.push({ status: 'dropped' });
    return 'failed';
  });
  await act(async () => connectedWith(micWent('done')));
  expect(screen.getByTestId('room-closed-dropped')).toBeTruthy();
  expect(p.reportMicOff).not.toHaveBeenCalled();
});

test('two quick presses are one question, so its answer is never read as blocked', async () => {
  await waiting(NO_MIC);
  await press(R.controls.mute);
  await press(R.controls.mute);
  expect(p.media.askMic).toHaveBeenCalledTimes(1);
  await act(async () => answerMic('denied'));
  expect(screen.getByTestId('room-notice-mic-denied')).toBeTruthy();
  await press(R.controls.mute);
  expect(p.media.askMic).toHaveBeenCalledTimes(2);
});

test('the camera pressed while the microphone is asked: still one question', async () => {
  await waiting(NO);
  await press(R.controls.mute);
  await press(R.controls.camera);
  expect(p.media.ask).not.toHaveBeenCalled();
  await act(async () => answerMic('granted'));
  expect(screen.getByTestId('room-notice-cam-denied')).toBeTruthy();
});

test('two quick presses in the room are one question too', async () => {
  await waiting(NO_MIC);
  p.client.connect.mockResolvedValue(micWent('done'));
  await join(p, false);
  await press(R.controls.mute);
  await press(R.controls.mute);
  expect(p.media.askMic).toHaveBeenCalledTimes(1);
  await act(async () => answerMic('granted'));
  expect(p.client.setMic).toHaveBeenCalledWith(true);
});

test('allowed while connecting, but it does not start: the notice says that', async () => {
  await waiting(NO_MIC);
  await press(R.mic.allow);
  await press(R.preview.join);
  await act(async () => answerMic('granted'));
  p.client.setMic.mockResolvedValue('failed');
  await act(async () => connectedWith(micWent('done')));
  await connected(p, false);
  expect(screen.getByText(R.mic.failed)).toBeTruthy();
  expect(p.reportMicOff.mock.calls).toEqual([['failed']]);
});

test('both allowed while connecting come on at once: nothing opens later behind a mute', async () => {
  await waiting(NO);
  await press(R.permission.allowBoth);
  await press(R.preview.join);
  await act(async () => answerBoth(ALL));
  p.client.setCamera.mockImplementation(() => new Promise(() => undefined));
  await act(async () => connectedWith(micWent('done')));
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
  expect(p.client.setMic.mock.calls).toEqual([[true]]);
});

test('the microphone asked while joining opens no camera that was kept off', async () => {
  p = fakePlatform(NO, NO_MIC);
  p.devices.load.mockResolvedValue({ mic: true, cam: false });
  await allow(p, { rememberChoice: true });
  p.media.askMic.mockImplementation(() => new Promise(() => undefined));
  await press(R.mic.allow);
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: false, cam: false });
});
