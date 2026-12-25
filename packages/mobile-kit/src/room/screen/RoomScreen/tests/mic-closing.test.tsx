import { act } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MediaAnswer } from '../../../model/room-types';
import type { MicTurn } from '../../../model/mic.types';
import { t } from '../../../../lib/i18n/i18n';
import { join, mount, press, watchPhone } from './mic-kit';

let p: FakePlatform;

beforeEach(async () => {
  watchPhone();
  p = fakePlatform();
  p.client.connect.mockResolvedValue('failed');
  await mount(p);
  await join(p, false);
});

const drop = () => act(async () => p.client.push({ status: 'dropped' }));

test('the room closes while the phone asks: the mic is not opened behind it', async () => {
  let answer: (a: MediaAnswer) => void = () => undefined;
  p.media.askMic.mockImplementation(() => new Promise((r) => (answer = r)));
  await press(t.common.retry);
  await drop();
  await act(async () => answer('granted'));
  expect(p.client.setMic).not.toHaveBeenCalled();
});

test('the room closes while the mic starts: the lost connection is not reported as a mic', async () => {
  let turned: (turn: MicTurn) => void = () => undefined;
  p.client.setMic.mockImplementation(() => new Promise((r) => (turned = r)));
  await press(t.common.retry);
  await drop();
  await act(async () => turned('refused'));
  expect(p.reportMicOff.mock.calls).toEqual([['failed']]);
});
