import { screen } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import { awayFor, onCamera, push } from './camera-kit';
import { press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const M = t.classroom.mute;
const CAMERA = `${M.camByStaff}\n${R.cam.reopenHint}`;
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
});

test('closed by the staff: who did it, and how to turn it on again', async () => {
  await onCamera(p);
  await push(p, { camOn: false });
  expect(screen.getByText(CAMERA)).toBeTruthy();
  await press(R.controls.camera);
  expect(screen.queryByText(CAMERA)).toBeNull();
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
});

test('one’s own press, and the camera on again, say nothing', async () => {
  await onCamera(p);
  await press(R.controls.camera);
  await push(p, { camOn: false });
  expect(screen.queryByText(CAMERA)).toBeNull();
  await push(p, { camOn: true });
  await push(p, { camOn: false });
  expect(screen.getByText(CAMERA)).toBeTruthy();
  await push(p, { camOn: true });
  expect(screen.queryByText(CAMERA)).toBeNull();
});

test('a camera lost with the connection, or by the phone, is not the staff’s doing', async () => {
  await onCamera(p);
  p.client.reviveCamera.mockResolvedValue('failed');
  await awayFor(60);
  await push(p, { camOn: false });
  expect(screen.queryByText(CAMERA)).toBeNull();
  await push(p, { camOn: true });
  await push(p, { status: 'dropped', camOn: false });
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  await push(p, { status: 'connected' });
  expect(screen.queryByText(CAMERA)).toBeNull();
});

test('LiveKit takes the camera out and in again as it reconnects: not the staff’s doing', async () => {
  await onCamera(p);
  await push(p, { status: 'reconnecting' });
  await push(p, { camOn: false });
  expect(screen.queryByText(CAMERA)).toBeNull();
  await push(p, { camOn: true });
  await push(p, { status: 'connected' });
  expect(screen.queryByText(CAMERA)).toBeNull();
});

test('both closed: one short notice for the two, which stays as no one hears this person', async () => {
  await onCamera(p);
  await push(p, { camOn: false, micOn: false });
  const both = `${R.cam.bothByStaff}\n${R.cam.reopenBothHint}`;
  expect(screen.getByText(both)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.common.close })).toBeNull();
  await push(p, { micOn: true });
  expect(screen.getByText(CAMERA)).toBeTruthy();
});

test('the camera may stay closed, so its notice can be put away', async () => {
  await onCamera(p);
  await push(p, { camOn: false });
  await press(t.common.close);
  expect(screen.queryByText(CAMERA)).toBeNull();
});
