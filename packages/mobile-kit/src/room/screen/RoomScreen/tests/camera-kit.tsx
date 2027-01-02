import { deviceNowMs } from '@ab/client-core';
import { screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import type { RoomSnapshot } from '../../../model/room-types';
import { tile, type FakePlatform } from '../../../state/room-test-kit';
import { comeBack, mount, outOfApp, press, settled } from './mic-kit';

// Test-only: the room screen with one's own camera on, and its time out of the app.

const MINE = tile({ key: 'me:camera', identity: 'me', local: true, camOn: true, video: {} });

export const push = (p: FakePlatform, next: Partial<RoomSnapshot>) =>
  settled(() => p.client.push(next));

/** In the room, one's own camera and microphone on. */
export async function onCamera(p: FakePlatform) {
  await mount(p);
  await press(t.mobileRoom.preview.join);
  await push(p, { status: 'connected', micOn: true, camOn: true, tiles: [MINE] });
}

/** Out of the app for this long, then back in it; `meanwhile` comes `after` so many seconds. */
export async function awayFor(
  seconds: number,
  meanwhile?: { after: number; happens: () => Promise<unknown> },
) {
  const left = deviceNowMs();
  const clock = jest.spyOn(Date, 'now');
  const at = (passed: number) => clock.mockImplementation(() => left + passed * 1000);
  await settled(outOfApp);
  if (meanwhile) {
    at(meanwhile.after);
    await meanwhile.happens();
  }
  at(seconds);
  await comeBack();
}

/** An answer of the phone or of LiveKit that the test gives later. */
export function later<T>(mock: jest.Mock<Promise<T>>) {
  let give: (value: T) => void = () => undefined;
  mock.mockImplementationOnce(() => new Promise<T>((done) => (give = done)));
  return (value: T) => settled(() => give(value));
}

/** Which cards of one's own devices are on the screen. */
const CARDS = [
  'cam-denied',
  'cam-blocked',
  'cam-failed',
  'mic-denied',
  'mic-blocked',
  'mic-failed',
];
export const cards = () => CARDS.filter((card) => screen.queryByTestId(`room-${card}`) !== null);
