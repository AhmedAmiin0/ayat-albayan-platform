import { screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { JoinTurns, MediaAnswer, MicTurn } from '../../../model/mic';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { cards, later, push } from './camera-kit';
import { ALL, allow, join, mount, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const FAILED = ['cam-failed'];
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
});

const joinsWith = (mic: MicTurn, cam: MicTurn) => p.client.connect.mockResolvedValue({ mic, cam });

test('joined, and it did not start: the same card', async () => {
  joinsWith('done', 'failed');
  await mount(p);
  await join(p, true);
  expect(cards()).toEqual(FAILED);
  expect(p.reportCamOff.mock.calls).toEqual([['failed']]);
  await press(t.common.retry);
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
});

test('an iPhone that refuses it as the room opens: the way to the settings', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  p.media.tellsRefusal = false;
  joinsWith('done', 'refused');
  await mount(p);
  await join(p, true);
  expect(screen.getByText(R.permission.camBlockedIos)).toBeTruthy();
  expect(p.reportCamOff.mock.calls).toEqual([['blocked']]);
});

test('neither started at the join: the microphone’s card first, then the camera’s', async () => {
  joinsWith('failed', 'failed');
  await mount(p);
  await join(p, false);
  expect(cards()).toEqual(['mic-failed']);
  await press(t.common.close);
  expect(cards()).toEqual(FAILED);
});

test('allowed while the room connects, but it does not start: said too', async () => {
  p = fakePlatform(NO, { mic: 'granted', cam: 'denied' });
  await allow(p);
  const answer = later<CamMicAnswer>(p.media.ask);
  const connect = later<JoinTurns>(p.client.connect);
  await press(R.permission.allowCam);
  await press(R.preview.join);
  await answer(ALL);
  p.client.setCamera.mockResolvedValue('failed');
  await connect({ mic: 'done', cam: 'done' });
  await push(p, { status: 'connected', micOn: true, camOn: false });
  expect(cards()).toEqual(FAILED);
});

test('turned on by hand before the join has told of it: that failure is over', async () => {
  p = fakePlatform(NO, { mic: 'denied', cam: 'granted' });
  await allow(p);
  const answer = later<MediaAnswer>(p.media.askMic);
  const connect = later<JoinTurns>(p.client.connect);
  await press(R.mic.allow);
  await press(R.preview.join);
  await answer('granted');
  const micStarts = later<MicTurn>(p.client.setMic);
  await connect({ mic: 'done', cam: 'failed' });
  await push(p, { status: 'connected', micOn: false, camOn: true });
  await micStarts('done');
  await push(p, { camOn: false });
  expect(cards()).toEqual([]);
});
