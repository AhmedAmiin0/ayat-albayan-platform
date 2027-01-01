import { act } from '@testing-library/react-native';
import type { CamMicAnswer } from '../../../model/room-types';
import type { FakePlatform } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import {
  BOTH,
  entersWith,
  lesson,
  MIC_ONLY,
  newPhone,
  NO_CAM,
  phone,
  slowConnect,
} from './lessons-kit';
import { ALL, comeBack, connected, press } from './mic-kit';

const R = t.mobileRoom;

beforeEach(() => {
  newPhone();
  phone.kept = BOTH;
});

/** Allowed in the phone's settings while the room connects. */
async function allowedMeanwhile(p: FakePlatform, connect: (turn: 'done') => void) {
  await entersWith(p, MIC_ONLY);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await act(async () => connect('done'));
  expect(p.client.setCamera).not.toHaveBeenCalled();
}

async function allowedThenRejoined(p: FakePlatform) {
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await act(async () => p.client.push({ status: 'dropped' }));
  p.client.connect.mockClear();
  await press(t.classroom.rejoin);
  await entersWith(p, MIC_ONLY);
}

test.each([
  ['the family’s preview', { rememberChoice: true }],
  ['the staff’s preview', {}],
  ['the push', { direct: true }],
])('kept on, shown off as refused in %s, then joined: it stays off', async (_, entry) => {
  const p = await lesson(NO_CAM, NO_CAM, entry);
  const connect = slowConnect(p);
  await press(R.permission.allow);
  await press(R.preview.join);
  await allowedMeanwhile(p, connect);
  expect(phone.kept).toEqual(BOTH);
});

test.each([
  ['a later lesson', { rememberChoice: true }],
  ['the push', { direct: true }],
])('kept on but refused, straight in from %s: it stays off', async (_, entry) => {
  const p = await lesson(NO_CAM, NO_CAM, entry);
  const connect = slowConnect(p);
  await press(R.permission.skip);
  await allowedMeanwhile(p, connect);
});

test.each([
  ['by the join button', R.permission.allow, true],
  ['straight in', R.permission.skip, false],
])('kept on, shown off, joined %s, allowed later: a rejoin leaves it off', async (...way) => {
  const [, answer, button] = way;
  const p = await lesson(NO_CAM);
  await press(answer);
  if (button) await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
  await connected(p, true);
  await allowedThenRejoined(p);
});

test('joined while the phone still asks, refused, allowed later: a rejoin leaves it off', async () => {
  const p = await lesson(NO_CAM);
  await press(R.permission.allow);
  let answer: (now: CamMicAnswer) => void = () => undefined;
  p.media.ask.mockImplementation(() => new Promise((r) => (answer = r)));
  await press(R.permission.allowCam);
  await press(R.preview.join);
  await act(async () => answer(NO_CAM));
  await connected(p, true);
  await allowedThenRejoined(p);
});
