import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import { awayFor, onCamera, push } from './camera-kit';
import { join, mount, press, settled, watchPhone } from './mic-kit';

// Out of the app as one of the phone's own boxes stands over it, with one's own camera on.

const R = t.mobileRoom;
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
});

const reopened = () => p.client.reviveCamera.mock.calls.length;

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

/** Pressed: the box is up until the answer given later. */
async function boxUp() {
  await onCamera(p);
  let answer: () => void = () => undefined;
  p.client.asking.mockReturnValue(new Promise<void>((done) => (answer = done)));
  return async () => {
    p.client.asking.mockReturnValue(null);
    await settled(answer);
  };
}

test('the box that asks to share the screen, read for a while and answered: no absence', async () => {
  const answer = await boxUp();
  await awayFor(20, { after: 19, happens: answer });
  expect(reopened()).toBe(0);
});

test('that box answered straight into another app: the absence counts from the answer', async () => {
  const answer = await boxUp();
  await awayFor(50, { after: 5, happens: answer });
  expect(reopened()).toBe(1);
});

test('refused is an answer too', async () => {
  await onCamera(p);
  let refuse: (why: Error) => void = () => undefined;
  p.client.asking.mockReturnValue(new Promise((_, no) => (refuse = no)));
  await awayFor(50, { after: 5, happens: () => settled(() => refuse(new Error('no'))) });
  expect(reopened()).toBe(1);
});
