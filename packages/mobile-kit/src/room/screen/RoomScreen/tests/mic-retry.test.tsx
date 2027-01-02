import { act, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MicTurn } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import { comeBack, join, micWent, mount, press, visitSettings, watchPhone } from './mic-kit';

const R = t.mobileRoom;
let p: FakePlatform;
let turned: (turn: MicTurn) => void;
let say: jest.SpyInstance;

beforeEach(() => {
  watchPhone();
  jest.replaceProperty(Platform, 'OS', 'ios');
  say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  p = fakePlatform();
});

async function joinedWith(turn: MicTurn) {
  p.client.connect.mockResolvedValue(micWent(turn));
  await mount(p);
  await join(p, false);
  p.client.setMic.mockImplementation(() => new Promise((r) => (turned = r)));
}
const said = (line: string) => say.mock.calls.filter(([m]) => m === line).length;
const busy = () => screen.queryByRole('button', { name: R.mic.tryingSpoken, busy: true });

test('a new try keeps the notice, its button busy; said again only when it fails', async () => {
  await joinedWith('failed');
  expect(said(R.mic.failed)).toBe(1);
  await press(t.common.retry);
  expect(screen.getByText(R.mic.failed)).toBeTruthy();
  expect(busy()).toBeTruthy();
  expect(said(R.mic.failed)).toBe(1);
  await act(async () => turned('failed'));
  expect(screen.getByRole('button', { name: t.common.retry })).toBeEnabled();
  expect(said(R.mic.failed)).toBe(2);
});

test('the try after the settings changes nothing on screen until the answer differs', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await joinedWith('refused');
  const line = screen.getByText(R.mic.blockedAndroid);
  await visitSettings();
  expect(p.client.setMic).toHaveBeenCalledWith(true);
  expect(busy()).toBeNull();
  expect(screen.getByText(R.mic.blockedAndroid)).toBe(line);
  await act(async () => turned('refused'));
  expect(screen.getByText(R.mic.blockedAndroid)).toBe(line);
  await visitSettings();
  await act(async () => turned('failed'));
  expect(screen.getByText(R.mic.failed)).toBeTruthy();
  expect(p.reportMicOff.mock.calls).toEqual([['blocked'], ['failed']]);
});

test('a microphone that did not start is not taken for a refusal that is over', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await joinedWith('failed');
  await comeBack();
  expect(screen.getByText(R.mic.failed)).toBeTruthy();
  expect(p.client.setMic).not.toHaveBeenCalled();
});

test('closed during the try after the settings: it stays closed', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await joinedWith('refused');
  await visitSettings();
  await press(t.common.close);
  await act(async () => turned('refused'));
  expect(screen.queryByTestId(/^room-mic-/)).toBeNull();
});

test("one's own try is not doubled by the phone's dialog bringing the app back", async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await joinedWith('refused');
  await press(R.permission.openSettings);
  await press(R.controls.mute);
  await comeBack();
  expect(p.client.setMic).toHaveBeenCalledTimes(1);
});

test('the room drops during a try: the next join does not start busy', async () => {
  await joinedWith('failed');
  await press(t.common.retry);
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await join(p, false);
  expect(screen.getByRole('button', { name: t.common.retry })).toBeEnabled();
});

test('a reason is reported once a visit, also after closing the notice and after a rejoin', async () => {
  await joinedWith('refused');
  await press(t.common.close);
  p.client.setMic.mockResolvedValue('refused');
  await press(R.controls.mute);
  expect(screen.getByTestId('room-mic-blocked')).toBeTruthy();
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await join(p, false);
  expect(screen.getByTestId('room-mic-blocked')).toBeTruthy();
  expect(p.reportMicOff.mock.calls).toEqual([['blocked']]);
});

test('back on by the notice: said once, as its button is gone; a plain press says nothing', async () => {
  await joinedWith('failed');
  await press(t.common.retry);
  expect(said(R.mic.on)).toBe(0);
  await act(async () => turned('done'));
  expect(said(R.mic.on)).toBe(1);
  await press(R.controls.mute);
  await act(async () => turned('done'));
  expect(said(R.mic.on)).toBe(1);
});
