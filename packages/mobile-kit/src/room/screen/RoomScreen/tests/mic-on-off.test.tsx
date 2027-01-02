import { act, screen } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MicTurn } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import { allow, comeBack, connected, join, micWent, mount, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const STAFF_MUTE = `${t.classroom.mute.byStaff}\n${R.mutedHint}`;
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
});

const micNotice = () => screen.queryByTestId(/^room-mic-/);

async function startedLate() {
  p.client.connect.mockResolvedValue(micWent('failed'));
  await mount(p);
  await join(p, false);
  expect(screen.getByTestId('room-mic-failed')).toBeTruthy();
  await connected(p, true);
  expect(micNotice()).toBeNull();
}

async function mutedByStaff() {
  await mount(p);
  await join(p, true);
  await connected(p, false);
  expect(screen.getByText(STAFF_MUTE)).toBeTruthy();
}

test('it started late, then the staff mute: only their notice, the old failure is over', async () => {
  await startedLate();
  await connected(p, false);
  expect(screen.getByText(STAFF_MUTE)).toBeTruthy();
  expect(micNotice()).toBeNull();
});

test('it started late, then one mutes oneself: no notice', async () => {
  await startedLate();
  await press(R.controls.mute);
  expect(p.client.setMic).toHaveBeenCalledWith(false);
  await connected(p, false);
  expect(micNotice()).toBeNull();
  expect(screen.queryByText(STAFF_MUTE)).toBeNull();
});

test('a try that says failed while the mic is on shows nothing', async () => {
  p.client.connect.mockResolvedValue(micWent('failed'));
  await mount(p);
  await join(p, false);
  let turned: (turn: MicTurn) => void = () => undefined;
  p.client.setMic.mockImplementation(() => new Promise((r) => (turned = r)));
  await press(t.common.retry);
  await connected(p, true);
  await act(async () => turned('failed'));
  expect(micNotice()).toBeNull();
});

test('muted by the staff, then the mic does not start: their notice does not come back', async () => {
  await mutedByStaff();
  p.client.setMic.mockResolvedValue('failed');
  await press(R.controls.mute);
  expect(await screen.findByTestId('room-mic-failed')).toBeTruthy();
  expect(screen.queryByText(STAFF_MUTE)).toBeNull();
  p.client.setMic.mockImplementation(() => new Promise(() => undefined));
  await press(t.common.retry);
  expect(screen.getByTestId('room-mic-failed')).toBeTruthy();
  expect(screen.queryByText(STAFF_MUTE)).toBeNull();
});

test('nor when the notice is closed by hand', async () => {
  await mutedByStaff();
  p.client.setMic.mockResolvedValue('failed');
  await press(R.controls.mute);
  await press(t.common.close);
  expect(screen.queryByText(STAFF_MUTE)).toBeNull();
});

test('joined muted on purpose while the phone refuses: no notice and no report', async () => {
  p = fakePlatform(NO, { mic: 'granted', cam: 'granted' });
  await allow(p);
  await press(R.controls.mute);
  p.media.check.mockResolvedValue(NO);
  await comeBack();
  await join(p, false);
  expect(micNotice()).toBeNull();
  expect(p.reportMicOff).not.toHaveBeenCalled();
});

test('a new join clears the staff’s mute: its notice belonged to the room before', async () => {
  await mutedByStaff();
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await join(p, false);
  expect(screen.queryByText(STAFF_MUTE)).toBeNull();
});
