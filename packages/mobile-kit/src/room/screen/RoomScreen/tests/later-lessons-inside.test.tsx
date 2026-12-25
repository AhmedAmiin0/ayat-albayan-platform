import { act, screen, waitFor } from '@testing-library/react-native';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import {
  BOTH,
  entersWith,
  lesson,
  MIC_ONLY,
  NO_CAM,
  phone,
  refusedOnce,
  slowConnect,
  newPhone,
} from './lessons-kit';
import { ALL, comeBack, connected, press } from './mic-kit';

const R = t.mobileRoom;

beforeEach(newPhone);

test('still refused and skipped: straight in, and a rejoin opens no camera either', async () => {
  await refusedOnce();
  const p = await lesson(NO_CAM);
  await press(R.permission.skip);
  await entersWith(p, MIC_ONLY);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await connected(p, true);
  await act(async () => p.client.push({ status: 'dropped' }));
  p.client.connect.mockClear();
  await press(t.classroom.rejoin);
  await entersWith(p, MIC_ONLY);
});

test('skipped, then allowed in the settings while it connects: the camera stays closed', async () => {
  await refusedOnce();
  const p = await lesson(NO_CAM);
  const connect = slowConnect(p);
  await press(R.permission.skip);
  await entersWith(p, MIC_ONLY);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await act(async () => connect('done'));
  expect(p.client.setCamera).not.toHaveBeenCalled();
  expect(phone.kept).toEqual({ mic: true });
});

test('allowed by the camera button in the room: chosen for the next lesson', async () => {
  await refusedOnce();
  const p = await lesson(NO_CAM, ALL);
  await press(R.permission.skip);
  await connected(p, true);
  await press(R.controls.camera);
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
  await waitFor(() => expect(phone.kept).toEqual(BOTH));
});

test('allowed while the room connects: that is kept too', async () => {
  const p = await lesson(NO_CAM);
  await press(R.permission.allow);
  let answer: (a: CamMicAnswer) => void = () => undefined;
  p.media.ask.mockImplementation(() => new Promise((r) => (answer = r)));
  const connect = slowConnect(p);
  await press(R.permission.allowCam);
  await press(R.preview.join);
  expect(phone.kept).toEqual({ mic: true });
  await act(async () => answer(ALL));
  await act(async () => connect('done'));
  await waitFor(() => expect(phone.kept).toEqual(BOTH));
});

test('allowed in the settings, then the camera button: for this visit, not the next', async () => {
  await refusedOnce();
  const p = await lesson(NO_CAM);
  await press(R.permission.skip);
  await connected(p, true);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await press(R.controls.camera);
  expect(p.media.askCam).not.toHaveBeenCalled();
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
  expect(phone.kept).toEqual({ mic: true });
  const next = await lesson(ALL);
  expect(screen.getByTestId('room-preview')).toBeTruthy();
  expect(next.client.connect).not.toHaveBeenCalled();
});
