import { act } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MediaAnswer, MicTurn } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import { join, micWent, mount, NO, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
let p: FakePlatform;

beforeEach(watchPhone);

async function joinedRefused() {
  p = fakePlatform(NO);
  await mount(p);
  await press(R.permission.skip);
  await join(p, false);
}
async function joinedFailed() {
  p = fakePlatform();
  p.client.connect.mockResolvedValue(micWent('failed'));
  await mount(p);
  await join(p, false);
}

const CLOSED = ['dropped', 'ended', 'removed', 'duplicate'] as const;
type Closed = (typeof CLOSED)[number];
const close = (status: Closed) => act(async () => p.client.push({ status }));

test.each(CLOSED)('%s while the phone asks: no mic is opened behind it', async (status) => {
  await joinedRefused();
  let answer: (a: MediaAnswer) => void = () => undefined;
  p.media.askMic.mockImplementation(() => new Promise((r) => (answer = r)));
  await press(R.mic.allow);
  await close(status);
  await act(async () => answer('granted'));
  expect(p.client.setMic).not.toHaveBeenCalled();
});

test.each(CLOSED)('%s while the mic starts: that is not reported as a mic', async (status) => {
  await joinedFailed();
  let turned: (turn: MicTurn) => void = () => undefined;
  p.client.setMic.mockImplementation(() => new Promise((r) => (turned = r)));
  await press(t.common.retry);
  await close(status);
  await act(async () => turned('refused'));
  expect(p.reportMicOff.mock.calls).toEqual([['failed']]);
});
