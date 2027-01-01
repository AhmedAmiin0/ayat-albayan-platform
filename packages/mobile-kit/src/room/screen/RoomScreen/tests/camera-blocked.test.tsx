import { act, screen } from '@testing-library/react-native';
import { Linking, Platform } from 'react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import {
  ALL,
  comeBack,
  connected,
  join,
  mount,
  NO,
  press,
  visitSettings,
  watchPhone,
} from './mic-kit';

const R = t.mobileRoom;
const P = R.permission;
const CAM_NO = { mic: 'granted', cam: 'denied' } as const;
const CAM_BLOCKED = { mic: 'granted', cam: 'blocked' } as const;
let p: FakePlatform;

beforeEach(watchPhone);

/** In the room with the microphone on, the phone answering the camera's question with `cam`. */
async function inRoom(ask: typeof CAM_NO | typeof CAM_BLOCKED) {
  p = fakePlatform(CAM_NO, ask);
  await mount(p);
  await press(P.skip);
  await join(p, true);
  await press(R.controls.camera);
}

test('blocked for good: the reason, and the way to the phone’s settings', async () => {
  await inRoom(CAM_BLOCKED);
  expect(screen.getByTestId('room-cam-blocked')).toBeTruthy();
  expect(screen.getByText(P.camBlockedRoom)).toBeTruthy();
  await press(P.openSettings);
  expect(Linking.openSettings).toHaveBeenCalledTimes(1);
  expect(p.client.setCamera).not.toHaveBeenCalled();
});

test('allowed there: the notice goes, and the camera opens only once the person asks', async () => {
  await inRoom(CAM_BLOCKED);
  p.media.check.mockResolvedValue(ALL);
  await visitSettings();
  expect(screen.queryByTestId('room-cam-blocked')).toBeNull();
  expect(p.client.setCamera).not.toHaveBeenCalled();
  await press(R.controls.camera);
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
});

test('back from the settings still refused, it may be asked again: «allow» asks', async () => {
  await inRoom(CAM_BLOCKED);
  await visitSettings();
  expect(screen.getByText(P.camDenied)).toBeTruthy();
  p.media.askCam.mockResolvedValue('granted');
  await press(P.allowCam);
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
  expect(screen.queryByText(P.camDenied)).toBeNull();
});

test('refused once: the reason, and «allow» asks the phone again', async () => {
  await inRoom(CAM_NO);
  expect(screen.getByText(P.camDenied)).toBeTruthy();
  await press(P.allowCam);
  expect(p.media.askCam).toHaveBeenCalledTimes(2);
  expect(screen.getByTestId('room-cam-denied')).toBeTruthy();
});

test('closed by its cross; another press says it again', async () => {
  await inRoom(CAM_BLOCKED);
  await press(t.common.close);
  expect(screen.queryByTestId('room-cam-blocked')).toBeNull();
  await press(R.controls.camera);
  expect(screen.getByTestId('room-cam-blocked')).toBeTruthy();
});

test('it answers the newest press, so it stands in the microphone’s place until closed', async () => {
  p = fakePlatform(NO, { mic: 'denied', cam: 'blocked' });
  await mount(p);
  await press(P.skip);
  await join(p, false);
  await press(R.controls.camera);
  expect(screen.getByTestId('room-cam-blocked')).toBeTruthy();
  expect(screen.queryByTestId('room-mic-denied')).toBeNull();
  await press(t.common.close);
  expect(screen.getByTestId('room-mic-denied')).toBeTruthy();
});

test('the microphone pressed after it and refused: its own notice takes the place', async () => {
  p = fakePlatform(NO, { mic: 'blocked', cam: 'blocked' });
  await mount(p);
  await press(P.skip);
  await join(p, false);
  await press(R.controls.camera);
  await press(R.controls.mute);
  expect(screen.getByTestId('room-mic-blocked')).toBeTruthy();
  expect(screen.queryByTestId('room-cam-blocked')).toBeNull();
});

test('an iPhone refuses only as the camera starts: the same notice, in its own words', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  p = fakePlatform();
  p.media.tellsRefusal = false;
  await mount(p);
  await join(p, true);
  p.client.setCamera.mockResolvedValueOnce('refused');
  await press(R.controls.camera);
  expect(screen.getByText(P.camBlockedIos)).toBeTruthy();
  await comeBack();
  expect(screen.getByTestId('room-cam-blocked')).toBeTruthy();
});

test('a camera that comes on, or a new join, leaves no notice behind', async () => {
  await inRoom(CAM_BLOCKED);
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  await connected(p, true);
  expect(screen.queryByTestId('room-cam-blocked')).toBeNull();
});
