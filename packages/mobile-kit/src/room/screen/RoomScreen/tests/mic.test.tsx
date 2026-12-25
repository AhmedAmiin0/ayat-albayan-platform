import { act, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { CREDS, fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MicTurn } from '../../../model/mic.types';
import { t } from '../../../../lib/i18n/i18n';
import {
  ALL,
  allow,
  BLOCKED,
  comeBack,
  connected,
  join,
  mount,
  NO,
  press,
  watchPhone,
} from './mic-kit';

const R = t.mobileRoom;
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
});

async function joinBlocked() {
  p = fakePlatform(NO, BLOCKED);
  await allow(p);
  await join(p, false);
}

async function joinFailed() {
  p.client.connect.mockResolvedValue('failed');
  await mount(p);
  await join(p, false);
}

test('joined while blocked: the room says so, opens the settings, and reports it once', async () => {
  await joinBlocked();
  expect(screen.getByText(R.mic.blocked)).toBeTruthy();
  await press(R.permission.openSettings);
  expect(Linking.openSettings).toHaveBeenCalledTimes(1);
  await press(R.controls.mute);
  expect(p.client.setMic).not.toHaveBeenCalled();
  expect(p.reportMicOff.mock.calls).toEqual([['blocked']]);
});

test('allowed in the settings during the lesson: the mic comes on by itself', async () => {
  await joinBlocked();
  await comeBack();
  expect(p.media.askMic).not.toHaveBeenCalled();
  p.media.check.mockResolvedValue(ALL);
  p.media.askMic.mockResolvedValue('granted');
  await comeBack();
  expect(p.client.setMic).toHaveBeenCalledWith(true);
  await connected(p, true);
  expect(screen.queryByTestId('room-mic-blocked')).toBeNull();
});

test('both allowed in the settings: a rejoin after a drop has the camera as well', async () => {
  p = fakePlatform(NO, { mic: 'blocked', cam: 'blocked' });
  await allow(p);
  await join(p, false);
  p.media.check.mockResolvedValue(ALL);
  p.media.askMic.mockResolvedValue('granted');
  await comeBack();
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenLastCalledWith(CREDS, { mic: true, cam: true });
});

test('allowed but it does not start: said, reported, and a new try clears it', async () => {
  await joinFailed();
  expect(screen.getByText(R.mic.failed)).toBeTruthy();
  expect(p.reportMicOff).toHaveBeenCalledWith('failed');
  await press(t.common.retry);
  expect(p.client.setMic).toHaveBeenCalledWith(true);
  expect(screen.queryByTestId('room-mic-failed')).toBeNull();
});

test('a new try takes the notice away, and says it again when it fails again', async () => {
  await joinFailed();
  let turned: (turn: MicTurn) => void = () => undefined;
  p.client.setMic.mockImplementation(() => new Promise((r) => (turned = r)));
  await press(t.common.retry);
  expect(screen.queryByTestId('room-mic-failed')).toBeNull();
  await act(async () => turned('failed'));
  expect(screen.getByTestId('room-mic-failed')).toBeTruthy();
});

test('a microphone that did not start is not tried again by coming back', async () => {
  await joinFailed();
  await comeBack();
  expect(p.media.askMic).not.toHaveBeenCalled();
  expect(p.client.setMic).not.toHaveBeenCalled();
});

test('the in-room button that fails (iOS refuses only then) offers the settings', async () => {
  await mount(p);
  await press(R.controls.mute);
  await join(p, false);
  expect(screen.queryByTestId(/^room-mic-/)).toBeNull();
  expect(p.reportMicOff).not.toHaveBeenCalled();
  p.client.setMic.mockResolvedValue('refused');
  await press(R.controls.mute);
  expect(await screen.findByTestId('room-mic-blocked')).toBeTruthy();
  expect(p.reportMicOff.mock.calls).toEqual([['blocked']]);
});

test('closed by hand: it stays closed, and coming back does not open the mic', async () => {
  await joinBlocked();
  await press(t.common.close);
  expect(screen.queryByTestId('room-mic-blocked')).toBeNull();
  p.media.check.mockResolvedValue(ALL);
  p.media.askMic.mockResolvedValue('granted');
  await comeBack();
  expect(p.media.askMic).not.toHaveBeenCalled();
  expect(p.client.setMic).not.toHaveBeenCalled();
});

test('each reason is reported once, whichever button met it', async () => {
  await joinFailed();
  p.media.askMic.mockResolvedValue('blocked');
  await press(t.common.retry);
  await press(R.controls.mute);
  expect(screen.getByTestId('room-mic-blocked')).toBeTruthy();
  expect(p.reportMicOff.mock.calls).toEqual([['failed'], ['blocked']]);
});

test('refused once (not blocked), then allowed in the settings: it comes on as well', async () => {
  p = fakePlatform(NO, NO);
  await allow(p);
  await join(p, false);
  expect(screen.getByTestId('room-mic-denied')).toBeTruthy();
  p.media.check.mockResolvedValue(ALL);
  p.media.askMic.mockResolvedValue('granted');
  await comeBack();
  expect(p.client.setMic).toHaveBeenCalledWith(true);
});
