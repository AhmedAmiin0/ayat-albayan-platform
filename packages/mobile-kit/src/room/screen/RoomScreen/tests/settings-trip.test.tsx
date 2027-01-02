import { act, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MediaAnswer } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import * as kit from './mic-kit';

const { ALL, allow, BLOCKED, comeBack, join, NO, outOfApp, press, visitSettings } = kit;
const R = t.mobileRoom;
const P = R.permission;
let p: FakePlatform;

beforeEach(kit.watchPhone);

/** «Ask every time» picked there: the check still says no, but the phone would ask again. */
const askEveryTime = () => p.media.askMic.mockResolvedValue('granted');

async function joinBlocked() {
  p = fakePlatform(NO, BLOCKED);
  await allow(p);
  await join(p, false);
}

test('back from the notice’s settings, still not allowed: the phone is asked', async () => {
  await joinBlocked();
  askEveryTime();
  await visitSettings();
  expect(Linking.openSettings).toHaveBeenCalled();
  expect(p.media.askMic).toHaveBeenCalledTimes(1);
  expect(p.client.setMic.mock.calls).toEqual([[true]]);
});

test('still blocked: the notice stays, and later returns ask nothing', async () => {
  await joinBlocked();
  await visitSettings();
  await comeBack();
  expect(p.media.askMic).toHaveBeenCalledTimes(1);
  expect(screen.getByText(R.mic.blockedAndroid)).toBeTruthy();
  expect(screen.getByRole('button', { name: P.openSettings })).toBeTruthy();
  expect(p.client.setMic).not.toHaveBeenCalled();
});

test('any other return to the app asks nothing', async () => {
  await joinBlocked();
  askEveryTime();
  await comeBack();
  expect(p.media.askMic).not.toHaveBeenCalled();
});

test('before joining: the way back offers «allow» in place of the settings', async () => {
  p = fakePlatform(NO, BLOCKED);
  await allow(p);
  p.media.check.mockResolvedValue({ ...ALL, mic: 'denied' });
  await comeBack();
  expect(screen.queryByRole('button', { name: R.mic.allow })).toBeNull();
  await visitSettings();
  expect(Linking.openSettings).toHaveBeenCalled();
  expect(p.media.askMic).not.toHaveBeenCalled();
  askEveryTime();
  await press(R.mic.allow);
  expect(screen.queryByTestId(/^room-notice-/)).toBeNull();
});

test('before joining, still blocked: asked by its button, it leads to the settings again', async () => {
  p = fakePlatform(NO, BLOCKED);
  await allow(p);
  p.media.check.mockResolvedValue({ ...ALL, mic: 'denied' });
  await visitSettings();
  await press(R.mic.allow);
  await comeBack();
  expect(screen.getByRole('button', { name: P.openSettings })).toBeTruthy();
});

test.each(['ended', 'removed', 'dropped', 'duplicate'] as const)(
  '%s during the trip: no question over the closed room',
  async (status) => {
    await joinBlocked();
    await press(P.openSettings);
    await act(async () => p.client.push({ status }));
    await comeBack();
    expect(p.media.askMic).not.toHaveBeenCalled();
  },
);

test('allowed in its own box after the trip: the card stays as it was until it is on', async () => {
  await joinBlocked();
  let answer: (a: MediaAnswer) => void = () => undefined;
  p.media.askMic.mockImplementation(() => new Promise((r) => (answer = r)));
  p.client.setMic.mockImplementation(() => new Promise(() => undefined));
  await visitSettings();
  await act(async () => outOfApp());
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  expect(screen.getByText(R.mic.blockedAndroid)).toBeTruthy();
  await act(async () => answer('granted'));
  await comeBack();
  expect(screen.getByText(R.mic.blockedAndroid)).toBeTruthy();
  expect(p.client.setMic.mock.calls).toEqual([[true]]);
});

test('a try that never ended before a new join does not hold its way back', async () => {
  await joinBlocked();
  p.media.askMic.mockImplementation(() => new Promise(() => undefined));
  await visitSettings();
  await act(async () => p.client.push({ status: 'dropped' }));
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await press(t.classroom.rejoin);
  p.client.connect.mockResolvedValue(kit.micWent('refused'));
  await join(p, false);
  await visitSettings();
  expect(p.client.setMic.mock.calls).toEqual([[true]]);
});

test('the card closed before the way back: allowed elsewhere later, nothing opens', async () => {
  await joinBlocked();
  await press(P.openSettings);
  await press(t.common.close);
  await press(R.controls.mute);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  expect(p.client.setMic).not.toHaveBeenCalled();
});

test('turned on by its button before the way back, then muted: coming back opens nothing', async () => {
  await joinBlocked();
  await press(P.openSettings);
  askEveryTime();
  await press(R.controls.mute);
  await kit.connected(p, true);
  await press(R.controls.mute);
  await kit.connected(p, false);
  expect(p.client.setMic.mock.calls).toEqual([[true], [false]]);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  expect(p.client.setMic.mock.calls).toEqual([[true], [false]]);
});
