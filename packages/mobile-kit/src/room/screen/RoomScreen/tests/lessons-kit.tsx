import { waitFor } from '@testing-library/react-native';
import { CREDS, fakePlatform, LESSON, type FakePlatform } from '../../../state/room-test-kit';
import type { DeviceChoice } from '../../../model/device-memory.types';
import type { JoinTurns } from '../../../model/mic';
import type { CamMicAnswer, MediaWish } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { micWent, mount, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
export const NO_CAM: CamMicAnswer = { mic: 'granted', cam: 'denied' };
export const BOTH: MediaWish = { mic: true, cam: true };
export const MIC_ONLY: MediaWish = { mic: true, cam: false };
/** What the phone keeps from one lesson to the next. */
export const phone: { kept: DeviceChoice | null } = { kept: null };
let lastVisit: Awaited<ReturnType<typeof mount>> | null = null;

export function newPhone() {
  watchPhone();
  phone.kept = null;
  lastVisit = null;
}

type Entry = Parameters<typeof mount>[1];

/** One visit to a room on a phone that keeps its choice from the visit before. */
async function visit(p: FakePlatform, entry: Entry): Promise<FakePlatform> {
  p.devices.load.mockImplementation(() => Promise.resolve(phone.kept));
  p.devices.save.mockImplementation((choice: DeviceChoice) => {
    phone.kept = choice;
    return Promise.resolve();
  });
  await lastVisit?.unmount();
  lastVisit = await mount(p, entry);
  return p;
}

/** A family's lesson; `entry` for another way in. */
export const lesson = (check: CamMicAnswer, ask = check, entry: Entry = { rememberChoice: true }) =>
  visit(fakePlatform(check, ask), entry);

export const meeting = (check: CamMicAnswer) =>
  visit(fakePlatform(check), { target: { kind: 'meeting', id: LESSON.id } });

/** The room connects when the test says so. */
export function slowConnect(p: FakePlatform): (turn: 'done') => void {
  let end: (turns: JoinTurns) => void = () => undefined;
  p.client.connect.mockImplementation(() => new Promise((r) => (end = r)));
  return (turn) => end(micWent(turn));
}

export const entersWith = (p: FakePlatform, wish: MediaWish) =>
  waitFor(() => expect(p.client.connect.mock.calls).toEqual([[CREDS, wish]]));

export async function refusedOnce() {
  const p = await lesson(NO_CAM);
  await press(R.permission.allow);
  await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
  expect(phone.kept).toEqual({ mic: true });
}
