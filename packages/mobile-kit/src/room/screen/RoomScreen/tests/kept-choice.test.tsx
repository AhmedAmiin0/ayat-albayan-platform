import { act, screen, waitFor } from '@testing-library/react-native';
import { CREDS, fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { CamMicAnswer, MediaWish } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import {
  ALL,
  allow,
  BLOCKED,
  camShown,
  comeBack,
  mount,
  NO,
  press,
  visitSettings,
  watchPhone,
} from './mic-kit';

const R = t.mobileRoom;
const NO_MIC: CamMicAnswer = { mic: 'denied', cam: 'granted' };
const NO_CAM: CamMicAnswer = { mic: 'granted', cam: 'denied' };
const CAM_KEPT_OFF: MediaWish = { mic: true, cam: false };
const MIC_KEPT_OFF: MediaWish = { mic: false, cam: true };

beforeEach(watchPhone);

function family(answer: CamMicAnswer, kept: MediaWish | null): FakePlatform {
  const p = fakePlatform(NO, answer);
  p.devices.load.mockResolvedValue(kept);
  return p;
}
async function joinedWith(p: FakePlatform, wish: MediaWish) {
  expect(p.client.connect).not.toHaveBeenCalled();
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, wish);
}

test('a preview that waits starts from the kept camera off, and joins and keeps it so', async () => {
  const p = family(BLOCKED, CAM_KEPT_OFF);
  await allow(p, { rememberChoice: true });
  expect(camShown(false)).toBeTruthy();
  p.media.check.mockResolvedValue(ALL);
  await visitSettings();
  expect(p.openPreview).not.toHaveBeenCalled();
  await joinedWith(p, CAM_KEPT_OFF);
  expect(p.devices.save.mock.calls).toEqual([[CAM_KEPT_OFF]]);
});

test('a family that keeps its microphone off: allowing the camera does not turn it on', async () => {
  const p = family(NO_CAM, MIC_KEPT_OFF);
  await allow(p, { rememberChoice: true });
  p.media.ask.mockResolvedValue(ALL);
  await press(R.permission.allowCam);
  await joinedWith(p, MIC_KEPT_OFF);
});

test('only what the kept choice leaves off is refused: nothing to say, so straight in', async () => {
  const p = family(NO_MIC, MIC_KEPT_OFF);
  await allow(p, { rememberChoice: true });
  await waitFor(() => expect(p.client.connect).toHaveBeenCalledWith(CREDS, MIC_KEPT_OFF));
  expect(screen.queryByTestId('room-preview')).toBeNull();
});

test.each([
  ['never chosen: off', null, false],
  ['kept on', { mic: false, cam: true }, true],
] as const)('from the push, waiting: the mic on, the camera %s', async (_, kept, cam) => {
  const p = family(NO_MIC, kept);
  await allow(p, { direct: true });
  p.media.askMic.mockResolvedValue('granted');
  await press(R.mic.allow);
  await joinedWith(p, { mic: true, cam });
});

test('a camera refused and shown off at the join stays off this visit, also once allowed', async () => {
  const p = family(NO_CAM, null);
  await allow(p, { rememberChoice: true });
  expect(camShown(false)).toBeTruthy();
  await joinedWith(p, CAM_KEPT_OFF);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await act(async () => p.client.push({ status: 'connected' }));
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  expect(p.client.connect.mock.calls).toEqual([
    [CREDS, CAM_KEPT_OFF],
    [CREDS, CAM_KEPT_OFF],
  ]);
});

test('a microphone refused at the join is kept as wanted', async () => {
  const p = family(NO_MIC, null);
  await allow(p, { rememberChoice: true });
  await joinedWith(p, { mic: false, cam: true });
  expect(p.devices.save.mock.calls).toEqual([[{ mic: true, cam: true }]]);
});

test('the staff preview starts with both on, whatever was kept', async () => {
  const p = fakePlatform();
  p.devices.load.mockResolvedValue({ mic: false, cam: false });
  await mount(p);
  await joinedWith(p, { mic: true, cam: true });
});

test('no camera opens before the kept choice is read', async () => {
  const p = fakePlatform();
  let read: (kept: MediaWish) => void = () => undefined;
  p.devices.load.mockImplementation(() => new Promise((r) => (read = r)));
  await mount(p, { rememberChoice: true });
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(p.openPreview).not.toHaveBeenCalled();
  await act(async () => read(CAM_KEPT_OFF));
  expect(p.openPreview).not.toHaveBeenCalled();
  expect(p.client.connect.mock.calls).toEqual([[CREDS, CAM_KEPT_OFF]]);
});

test('from the push, before the kept choice is read: the join waits for it', async () => {
  const p = fakePlatform();
  let read: (kept: MediaWish) => void = () => undefined;
  p.devices.load.mockImplementation(() => new Promise((r) => (read = r)));
  await mount(p, { direct: true });
  expect(p.client.connect).not.toHaveBeenCalled();
  await act(async () => read(MIC_KEPT_OFF));
  expect(p.client.connect.mock.calls).toEqual([[CREDS, { mic: true, cam: true }]]);
});

test('from the push, waiting, nothing pressed: the microphone kept off stays the choice', async () => {
  const p = family(NO_CAM, MIC_KEPT_OFF);
  await allow(p, { direct: true, rememberChoice: true });
  await joinedWith(p, { mic: true, cam: false });
  await waitFor(() => expect(p.devices.save.mock.calls).toEqual([[MIC_KEPT_OFF]]));
});
