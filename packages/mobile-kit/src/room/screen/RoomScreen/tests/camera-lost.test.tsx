import { screen } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MicTurn } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import { awayFor, cards, later, onCamera, push } from './camera-kit';
import { press, watchPhone } from './mic-kit';

// The room reconnected in full, and LiveKit could not bring one's own camera back with it.

const R = t.mobileRoom;
const LOST = { status: 'connected', camOn: false, camLost: true } as const;
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
});

const byStaff = () => screen.queryByText(new RegExp(t.classroom.mute.camByStaff));

/** LiveKit takes the camera out of the room before it opens it again. */
async function reconnecting() {
  await push(p, { status: 'reconnecting' });
  await push(p, { camOn: false });
}

test('said with a new try, and the reason alone reported', async () => {
  await onCamera(p);
  await reconnecting();
  expect(cards()).toEqual([]);
  await push(p, LOST);
  expect(cards()).toEqual(['cam-failed']);
  expect(byStaff()).toBeNull();
  expect(p.reportCamOff.mock.calls).toEqual([['failed']]);
  await press(t.common.retry);
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
});

test('back from an absence in the middle of it: the same card', async () => {
  await onCamera(p);
  await reconnecting();
  await push(p, { camOn: true });
  const revived = later<MicTurn>(p.client.reviveCamera);
  await awayFor(20);
  await push(p, LOST);
  await revived('done');
  expect(cards()).toEqual(['cam-failed']);
  expect(p.client.setCamera).not.toHaveBeenCalled();
});

test('told at once, without the steps between: still not the staff’s doing', async () => {
  await onCamera(p);
  await push(p, LOST);
  expect(byStaff()).toBeNull();
  expect(cards()).toEqual(['cam-failed']);
});

test('the card put away stays away until the next loss', async () => {
  await onCamera(p);
  await push(p, LOST);
  await press(t.common.close);
  await push(p, { micOn: false });
  expect(cards()).toEqual([]);
  await push(p, { camOn: true, camLost: false });
  await push(p, LOST);
  expect(cards()).toEqual(['cam-failed']);
});

test('one’s own press on the camera still runs: its answer alone is told', async () => {
  await onCamera(p);
  await reconnecting();
  const answer = later<MicTurn>(p.client.setCamera);
  await press(R.controls.camera);
  await push(p, LOST);
  expect(cards()).toEqual([]);
  expect(p.reportCamOff).not.toHaveBeenCalled();
  await answer('done');
  await push(p, { camOn: true, camLost: false });
  expect(cards()).toEqual([]);
});
