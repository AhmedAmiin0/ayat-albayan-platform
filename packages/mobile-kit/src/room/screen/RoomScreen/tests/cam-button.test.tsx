import { act, screen } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { ALL, camShown, comeBack, join, mount, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
let p: FakePlatform;
let answerBoth: (a: CamMicAnswer) => void;

beforeEach(watchPhone);

/** In the room without either device, the phone's question waiting for its answer. */
async function inRoomWithout() {
  p = fakePlatform(NO);
  p.media.ask.mockImplementation(() => new Promise((r) => (answerBoth = r)));
  await mount(p);
  await press(R.permission.skip);
  await join(p, false);
}

test('it asks first, in the one question the microphone shares', async () => {
  await inRoomWithout();
  await press(R.controls.camera);
  await press(R.controls.mute);
  expect(p.media.ask).toHaveBeenCalledTimes(1);
  expect(p.media.askMic).not.toHaveBeenCalled();
  expect(p.client.setCamera).not.toHaveBeenCalled();
  await act(async () => answerBoth(ALL));
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
  expect(p.client.setMic.mock.calls).toEqual([[true]]);
});

test('refused, the camera stays off, and the press is no wish for a rejoin', async () => {
  await inRoomWithout();
  await press(R.controls.camera);
  await act(async () => answerBoth(NO));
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
  expect(p.media.ask).not.toHaveBeenCalled();
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
});
