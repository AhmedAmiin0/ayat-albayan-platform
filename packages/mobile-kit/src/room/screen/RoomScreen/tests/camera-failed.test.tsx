import { act, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MicTurn } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import { cards, later, push } from './camera-kit';
import { comeBack, join, mount, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const FAILED = ['cam-failed'];
let p: FakePlatform;
let say: jest.SpyInstance;

beforeEach(() => {
  watchPhone();
  say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  p = fakePlatform();
});

const trying = () => screen.queryByRole('button', { name: R.cam.opening, busy: true });

/** In the room, where the camera's button was pressed and it did not start. */
async function pressedFailed() {
  await mount(p);
  await join(p, true);
  p.client.setCamera.mockResolvedValueOnce('failed');
  await press(R.controls.camera);
}

test('after a press: said, with a new try that shows it is running', async () => {
  await pressedFailed();
  expect(screen.getByText(R.cam.failed)).toBeTruthy();
  expect(p.reportCamOff.mock.calls).toEqual([['failed']]);
  const answer = later<MicTurn>(p.client.setCamera);
  await press(t.common.retry);
  expect(p.client.setCamera.mock.calls).toEqual([[true], [true]]);
  expect(trying()).toBeTruthy();
  await answer('failed');
  expect(screen.getByRole('button', { name: t.common.retry })).toBeEnabled();
  expect(p.reportCamOff).toHaveBeenCalledTimes(1);
});

test('the new try works: the card goes, and a screen reader hears it', async () => {
  await pressedFailed();
  await press(t.common.retry);
  expect(cards()).toEqual([]);
  expect(say).toHaveBeenCalledWith(R.cam.on);
});

test('a press on the microphone puts its card first; the camera’s waits behind it', async () => {
  await pressedFailed();
  p.client.setMic.mockResolvedValue('failed');
  await push(p, { micOn: false });
  await press(R.controls.mute);
  expect(cards()).toEqual(['mic-failed']);
  await press(t.common.close);
  expect(cards()).toEqual(FAILED);
});

test('coming back to the app does not take it for a refusal that is over', async () => {
  await pressedFailed();
  await comeBack();
  expect(cards()).toEqual(FAILED);
});

test('on after all, then off again: the old card does not return', async () => {
  await pressedFailed();
  await push(p, { camOn: true });
  await push(p, { camOn: false });
  expect(cards()).toEqual([]);
});

test('answered after the room dropped: nothing of it in the next join', async () => {
  await mount(p);
  await join(p, true);
  const answer = later<MicTurn>(p.client.setCamera);
  await press(R.controls.camera);
  await push(p, { status: 'dropped' });
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  await push(p, { status: 'connected' });
  await answer('failed');
  expect(cards()).toEqual([]);
  expect(p.reportCamOff).not.toHaveBeenCalled();
});

test('the phone’s refusals are reported too, each once a visit', async () => {
  p = fakePlatform({ mic: 'granted', cam: 'denied' }, { mic: 'granted', cam: 'blocked' });
  await mount(p);
  await press(R.permission.skip);
  await join(p, true);
  await press(R.controls.camera);
  await press(R.controls.camera);
  await act(async () => undefined);
  expect(p.reportCamOff.mock.calls).toEqual([['blocked']]);
});
