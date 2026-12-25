import { screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import * as kit from './mic-kit';

const { ALL, allow, BLOCKED, comeBack, join, NO, press, visitSettings } = kit;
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
