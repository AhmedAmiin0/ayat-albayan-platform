import { act, screen } from '@testing-library/react-native';
import { CREDS, fakePlatform } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import { ALL, allow, camShown, comeBack, mount, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const P = R.permission;
const BOTH_BLOCKED = { mic: 'blocked', cam: 'blocked' } as const;

beforeEach(watchPhone);

test('both refused, then the microphone allowed: only the camera is named', async () => {
  const p = fakePlatform(NO, NO);
  await allow(p);
  expect(screen.getByText(P.bothDenied)).toBeTruthy();
  p.media.askMic.mockResolvedValue('granted');
  await press(R.controls.mute);
  expect(screen.getByText(P.camDenied)).toBeTruthy();
  expect(screen.queryByText(P.bothDenied)).toBeNull();
});

test('both blocked: one sentence with both, and one way to the settings', async () => {
  const p = fakePlatform(NO, BOTH_BLOCKED);
  await allow(p);
  expect(screen.getAllByTestId(/^room-notice-/)).toHaveLength(1);
  expect(screen.getByText(P.bothBlocked)).toBeTruthy();
  p.media.check.mockResolvedValue({ mic: 'granted', cam: 'denied' });
  await comeBack();
  expect(screen.getByText(P.camBlocked)).toBeTruthy();
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  expect(screen.queryByTestId(/^room-notice-/)).toBeNull();
});

test('«اسمح بهما» asks for both in one dialog', async () => {
  const p = fakePlatform(NO, NO);
  await allow(p);
  p.media.ask.mockResolvedValue(ALL);
  await press(P.allowBoth);
  expect(p.media.ask).toHaveBeenCalledTimes(2);
  expect(screen.queryByTestId(/^room-notice-/)).toBeNull();
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, ALL_ON);
});

const ALL_ON = { mic: true, cam: true };

test('the camera is not shown on while refused, and its button asks the phone', async () => {
  const p = fakePlatform(NO, { mic: 'granted', cam: 'denied' });
  await allow(p);
  expect(camShown(false)).toBeTruthy();
  p.media.ask.mockResolvedValue(ALL);
  await press(R.controls.camera);
  expect(p.media.ask).toHaveBeenCalledTimes(2);
  expect(camShown(true)).toBeTruthy();
});

test('an allowed camera turned off and on asks the phone nothing', async () => {
  const p = fakePlatform();
  await mount(p);
  await press(R.controls.camera);
  expect(camShown(false)).toBeTruthy();
  await press(R.controls.camera);
  expect(camShown(true)).toBeTruthy();
  expect(p.media.ask).not.toHaveBeenCalled();
});

test('the camera allowed while the microphone is asked: that answer does not undo it', async () => {
  const p = fakePlatform(NO, NO);
  await allow(p);
  let answer: (a: 'granted') => void = () => undefined;
  p.media.askMic.mockImplementation(() => new Promise((r) => (answer = r)));
  await press(R.controls.mute);
  p.media.check.mockResolvedValue({ mic: 'denied', cam: 'granted' });
  await comeBack();
  await act(async () => answer('granted'));
  expect(screen.queryByTestId(/^room-notice-/)).toBeNull();
});
