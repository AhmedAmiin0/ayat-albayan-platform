import { screen } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MicTurn } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import { awayFor, cards, later, onCamera, push } from './camera-kit';
import { press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const SWITCH = R.controls.switchCamera;
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
});

const busySwitch = () => screen.queryByRole('button', { name: SWITCH, busy: true });

test('a second tap while the camera switches is ignored, and the button shows it', async () => {
  await onCamera(p);
  const answer = later<MicTurn>(p.client.switchCamera);
  await press(SWITCH);
  expect(busySwitch()).toBeTruthy();
  await press(SWITCH);
  expect(p.client.switchCamera).toHaveBeenCalledTimes(1);
  await answer('done');
  expect(busySwitch()).toBeNull();
  await press(SWITCH);
  expect(p.client.switchCamera).toHaveBeenCalledTimes(2);
});

test('the mirror follows the side the phone really opened', async () => {
  await onCamera(p);
  expect(screen.getByTestId('video-mirrored')).toBeTruthy();
  await push(p, { front: false });
  expect(screen.getByTestId('video-cover')).toBeTruthy();
  await push(p, { front: true });
  expect(screen.getByTestId('video-mirrored')).toBeTruthy();
});

test('neither side opens: the camera is turned off and the card says it', async () => {
  await onCamera(p);
  p.client.switchCamera.mockResolvedValue('failed');
  await press(SWITCH);
  expect(p.client.setCamera.mock.calls).toEqual([[false]]);
  await push(p, { camOn: false });
  expect(cards()).toEqual(['cam-failed']);
});

test('dropped during a switch: the next join starts with a button that works', async () => {
  await onCamera(p);
  const answer = later<MicTurn>(p.client.switchCamera);
  await press(SWITCH);
  await push(p, { status: 'dropped' });
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  await push(p, { status: 'connected' });
  expect(busySwitch()).toBeNull();
  await press(SWITCH);
  await answer('failed');
  expect(p.client.switchCamera).toHaveBeenCalledTimes(2);
  expect(p.client.setCamera).not.toHaveBeenCalled();
});

test('while the camera is opened again after an absence, the switch waits too', async () => {
  await onCamera(p);
  const answer = later<MicTurn>(p.client.reviveCamera);
  await awayFor(60);
  expect(busySwitch()).toBeTruthy();
  await press(SWITCH);
  expect(p.client.switchCamera).not.toHaveBeenCalled();
  await answer('done');
  expect(busySwitch()).toBeNull();
});
