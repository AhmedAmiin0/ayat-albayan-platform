import { act, screen } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MediaAnswer } from '../../../model/mic';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { ALL, camShown, comeBack, join, mount, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
let p: FakePlatform;
let answerCam: (a: MediaAnswer) => void;

beforeEach(watchPhone);

/** In the room without either device, the phone's question waiting for its answer. */
async function inRoomWithout() {
  p = fakePlatform(NO);
  p.media.askCam.mockImplementation(() => new Promise((r) => (answerCam = r)));
  await mount(p);
  await press(R.permission.skip);
  await join(p, false);
}

test('it asks for the camera alone: the microphone keeps its own question', async () => {
  await inRoomWithout();
  await press(R.controls.camera);
  expect(p.media.askCam).toHaveBeenCalledTimes(1);
  expect(p.media.ask).not.toHaveBeenCalled();
  expect(p.client.setCamera).not.toHaveBeenCalled();
  await act(async () => answerCam('granted'));
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
  expect(p.client.setMic).not.toHaveBeenCalled();
  expect(screen.getByTestId('room-mic-denied')).toBeTruthy();
});

test('one question at a time, also with the microphone pressed meanwhile', async () => {
  await inRoomWithout();
  await press(R.controls.camera);
  await press(R.controls.mute);
  expect(p.media.askMic).not.toHaveBeenCalled();
  await act(async () => answerCam('granted'));
  await press(R.controls.mute);
  expect(p.media.askMic).toHaveBeenCalledTimes(1);
});

test('both asked before joining, answered in the room: the card learns «blocked»', async () => {
  p = fakePlatform(NO, NO);
  let answerBoth: (a: CamMicAnswer) => void = () => undefined;
  await mount(p);
  await press(R.permission.skip);
  p.media.ask.mockImplementation(() => new Promise((r) => (answerBoth = r)));
  await press(R.permission.allowBoth);
  await join(p, false);
  expect(screen.getByTestId('room-mic-denied')).toBeTruthy();
  await act(async () => answerBoth({ mic: 'blocked', cam: 'denied' }));
  expect(screen.getByTestId('room-mic-blocked')).toBeTruthy();
});

test('refused, the camera stays off, and the press is no wish for a rejoin', async () => {
  await inRoomWithout();
  await press(R.controls.camera);
  await act(async () => answerCam('denied'));
  expect(p.client.setCamera).not.toHaveBeenCalled();
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(camShown(false)).toBeTruthy();
});

test('already allowed, it comes on without a question', async () => {
  p = fakePlatform();
  await mount(p);
  await join(p, true);
  await press(R.controls.camera);
  expect(p.media.askCam).not.toHaveBeenCalled();
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
});
