import { act, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MicTurn } from '../../../model/mic.types';
import { t } from '../../../../lib/i18n/i18n';
import { comeBack, join, mount, press, watchPhone } from './mic-kit';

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
  p.client.connect.mockResolvedValue(turn);
  await mount(p);
  await join(p, false);
  p.client.setMic.mockImplementation(() => new Promise((r) => (turned = r)));
}
const said = (line: string) => say.mock.calls.filter(([m]) => m === line).length;
const busy = () => screen.queryByRole('button', { name: R.mic.trying, busy: true });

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

test('the try on coming back shows and says nothing while the answer is the same', async () => {
  await joinedWith('refused');
  await comeBack();
  expect(p.client.setMic).toHaveBeenCalledWith(true);
  expect(screen.getByText(R.mic.blocked)).toBeTruthy();
  expect(busy()).toBeNull();
  await act(async () => turned('refused'));
  expect(screen.getByText(R.mic.blocked)).toBeTruthy();
  expect(said(R.mic.blocked)).toBe(1);
  await comeBack();
  await act(async () => turned('failed'));
  expect(screen.getByText(R.mic.failed)).toBeTruthy();
  expect(p.reportMicOff.mock.calls).toEqual([['blocked'], ['failed']]);
});

test('closed during the try on coming back: it stays closed', async () => {
  await joinedWith('refused');
  await comeBack();
  await press(t.common.close);
  await act(async () => turned('refused'));
  expect(screen.queryByTestId(/^room-mic-/)).toBeNull();
});

test("one's own try is not doubled by the phone's dialog bringing the app back", async () => {
  await joinedWith('refused');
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
