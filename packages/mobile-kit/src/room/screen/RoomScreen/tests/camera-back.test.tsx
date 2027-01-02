import { deviceNowMs } from '@ab/client-core';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { MicTurn } from '../../../model/mic';
import { t } from '../../../../lib/i18n/i18n';
import { awayFor, cards, later, onCamera, push } from './camera-kit';
import { comeBack, join, mount, outOfApp, press, settled, watchPhone } from './mic-kit';

const R = t.mobileRoom;
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
});

const reopened = () => p.client.reviveCamera.mock.calls.length;

test('back after a real absence, the camera is opened again, once for each absence', async () => {
  await onCamera(p);
  await awayFor(20);
  expect(reopened()).toBe(1);
  await comeBack();
  expect(reopened()).toBe(1);
  await awayFor(600);
  expect(reopened()).toBe(2);
});

test('a moment away does not touch it', async () => {
  await onCamera(p);
  await awayFor(1);
  expect(reopened()).toBe(0);
});

test('told twice that it left the app: the absence counts from the first', async () => {
  await onCamera(p);
  await settled(outOfApp);
  const left = deviceNowMs();
  jest.spyOn(Date, 'now').mockImplementation(() => left + 20_000);
  await settled(outOfApp);
  await comeBack();
  expect(reopened()).toBe(1);
});

test('reading the phone’s own question is no absence, unless it took over a minute', async () => {
  p = fakePlatform({ mic: 'denied', cam: 'granted' });
  await mount(p);
  await press(R.permission.skip);
  await join(p, false);
  await push(p, { camOn: true });
  p.media.askMic.mockImplementation(() => new Promise(() => undefined));
  await press(R.controls.mute);
  await awayFor(20);
  expect(reopened()).toBe(0);
  await awayFor(90);
  expect(reopened()).toBe(1);
});

test('nor is the box that asks to share the screen', async () => {
  await onCamera(p);
  p.client.asking.mockReturnValue(true);
  await awayFor(20);
  expect(reopened()).toBe(0);
});

test('a camera that was off stays off', async () => {
  await onCamera(p);
  await push(p, { camOn: false });
  await awayFor(60);
  expect(reopened()).toBe(0);
});

test.each([
  ['a switch', 'switchCamera', R.controls.switchCamera],
  ['a press', 'setCamera', R.controls.camera],
] as const)('%s still runs: it is left alone', async (_, action, button) => {
  await onCamera(p);
  p.client[action].mockImplementation(() => new Promise(() => undefined));
  await press(button);
  await awayFor(60);
  expect(reopened()).toBe(0);
});

test.each(['dropped', 'ended', 'removed', 'duplicate'] as const)(
  'the room is over meanwhile (%s): nothing opens',
  async (status) => {
    await onCamera(p);
    await push(p, { status });
    await awayFor(60);
    expect(reopened()).toBe(0);
  },
);

test('it cannot open: turned off, said with a new try, and the reason alone reported', async () => {
  await onCamera(p);
  p.client.reviveCamera.mockResolvedValue('failed');
  await awayFor(60);
  expect(p.client.setCamera.mock.calls).toEqual([[false]]);
  await push(p, { camOn: false });
  expect(cards()).toEqual(['cam-failed']);
  expect(p.reportCamOff.mock.calls).toEqual([['failed']]);
  await press(t.common.retry);
  expect(p.client.setCamera).toHaveBeenLastCalledWith(true);
});

test('left while it opens: no card, no report and nothing turned off', async () => {
  await onCamera(p);
  const answer = later<MicTurn>(p.client.reviveCamera);
  await awayFor(60);
  await push(p, { status: 'dropped', camOn: false });
  await answer('failed');
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  await push(p, { status: 'connected', micOn: true, camOn: false });
  expect(cards()).toEqual([]);
  expect(p.client.setCamera).not.toHaveBeenCalled();
  expect(p.reportCamOff).not.toHaveBeenCalled();
});

test('turned off by hand while it opens: it stays off, with no card', async () => {
  await onCamera(p);
  const answer = later<MicTurn>(p.client.reviveCamera);
  await awayFor(60);
  await press(R.controls.camera);
  await push(p, { camOn: false });
  await answer('failed');
  expect(p.client.setCamera.mock.calls).toEqual([[false]]);
  expect(cards()).toEqual([]);
});
