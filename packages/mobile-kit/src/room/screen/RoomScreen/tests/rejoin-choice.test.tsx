import { act, screen, waitFor } from '@testing-library/react-native';
import { CREDS, fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { CamMicAnswer, MediaWish } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { ALL, allow, connected, join, mount, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const NO_MIC: CamMicAnswer = { mic: 'denied', cam: 'granted' };
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform(NO_MIC, NO_MIC);
});

async function rejoin() {
  await act(async () => p.client.push({ status: 'dropped' }));
  p.client.connect.mockClear();
  await press(t.classroom.rejoin);
}
const rejoinedWith = (wish: MediaWish) =>
  waitFor(() => expect(p.client.connect).toHaveBeenCalledWith(CREDS, wish));

test('camera and microphone turned off inside: a rejoin opens neither', async () => {
  p = fakePlatform();
  await mount(p, { rememberChoice: true });
  await press(R.preview.join);
  await act(async () => p.client.push({ status: 'connected', micOn: true, camOn: true }));
  await press(R.controls.camera);
  await press(R.controls.mute);
  await connected(p, false);
  await rejoin();
  await rejoinedWith({ mic: false, cam: false });
  expect(p.devices.save.mock.calls).toEqual([[{ mic: true, cam: true }]]);
});

test('turned on inside after joining without them: a rejoin has both', async () => {
  p = fakePlatform();
  p.devices.load.mockResolvedValue({ mic: false, cam: false });
  await mount(p, { rememberChoice: true });
  await rejoinedWith({ mic: false, cam: false });
  await connected(p, false);
  await press(R.controls.camera);
  await press(R.controls.mute);
  await rejoin();
  await rejoinedWith({ mic: true, cam: true });
});

test('a microphone wanted but refused stays wanted: allowed since, a rejoin has it', async () => {
  p = fakePlatform(NO, NO);
  await mount(p, { rememberChoice: true });
  await press(R.permission.skip);
  await join(p, false);
  p.media.ask.mockResolvedValue(ALL);
  p.media.askMic.mockResolvedValue('granted');
  p.client.setMic.mockResolvedValue('failed');
  await press(R.controls.mute);
  await rejoin();
  await rejoinedWith({ mic: true, cam: false });
});

test('from the push, the mic turned off in the preview: a rejoin keeps it off', async () => {
  await allow(p, { direct: true });
  p.media.askMic.mockResolvedValue('granted');
  await press(R.mic.allow);
  await press(R.controls.mute);
  await join(p, false);
  await rejoin();
  await rejoinedWith({ mic: false, cam: false });
});

test('the staff room still shows the preview on a rejoin, as the room was left', async () => {
  p = fakePlatform();
  await mount(p);
  await join(p, true);
  await press(R.controls.mute);
  await connected(p, false);
  await rejoin();
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(p.client.connect).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: R.controls.mute, selected: true })).toBeTruthy();
});

test('from the push, the permissions skipped: straight in, and the room says the mic is off', async () => {
  await mount(p, { direct: true });
  await press(R.permission.skip);
  await rejoinedWith({ mic: false, cam: false });
  await connected(p, false);
  expect(await screen.findByTestId('room-mic-denied')).toBeTruthy();
});
