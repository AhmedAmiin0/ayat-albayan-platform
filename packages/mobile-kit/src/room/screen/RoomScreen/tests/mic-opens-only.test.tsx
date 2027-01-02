import { act, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import * as kit from './mic-kit';

const { ALL, allow, BLOCKED, comeBack, join, mount, NO, press, visitSettings } = kit;
const R = t.mobileRoom;
let p: FakePlatform;

beforeEach(kit.watchPhone);

const allowedElsewhere = () => {
  p.media.check.mockResolvedValue(ALL);
  p.media.askMic.mockResolvedValue('granted');
};

test('a voice note in the chat got the microphone allowed: the lesson does not open it', async () => {
  p = fakePlatform(NO);
  await mount(p);
  await press(R.permission.skip);
  await join(p, false);
  allowedElsewhere();
  await comeBack();
  expect(p.client.setMic).not.toHaveBeenCalled();
  expect(screen.getByText(R.mic.off)).toBeTruthy();
  await press(R.mic.turnOnSpoken);
  expect(p.client.setMic).toHaveBeenCalledWith(true);
  expect(p.reportMicOff.mock.calls).toEqual([['denied']]);
});

test('the trip to the settings counts once: allowed later, the button turns it on', async () => {
  p = fakePlatform(NO, BLOCKED);
  await allow(p);
  await join(p, false);
  await visitSettings();
  allowedElsewhere();
  await comeBack();
  expect(p.client.setMic).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: R.mic.turnOnSpoken })).toBeTruthy();
});

test('a trip begun before a new join does not count in it', async () => {
  p = fakePlatform(NO, BLOCKED);
  await allow(p);
  await join(p, false);
  await press(R.permission.openSettings);
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await join(p, false);
  allowedElsewhere();
  await comeBack();
  expect(p.client.setMic).not.toHaveBeenCalled();
});

test('iOS cannot tell a refusal by a check: coming back tries and changes nothing', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  p = fakePlatform();
  p.media.tellsRefusal = false;
  p.client.connect.mockResolvedValue(kit.micWent('refused'));
  await mount(p);
  await join(p, false);
  await visitSettings();
  expect(p.client.setMic).not.toHaveBeenCalled();
  expect(screen.getByText(R.mic.blocked)).toBeTruthy();
});
