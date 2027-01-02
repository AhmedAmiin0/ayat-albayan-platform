import { act, waitFor } from '@testing-library/react-native';
import { CREDS, fakePlatform } from '../../../state/room-test-kit';
import type { JoinTurns } from '../../../model/mic';
import type { CamMicAnswer, MediaWish } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { ALL, allow, comeBack, connected, micWent, mount, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const NO_CAM: CamMicAnswer = { mic: 'granted', cam: 'denied' };

beforeEach(watchPhone);

test('joined twice in one visit, the camera refused at first: still not chosen', async () => {
  const p = fakePlatform(NO_CAM, NO_CAM);
  await allow(p);
  await press(R.preview.join);
  await connected(p, true);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  expect(p.devices.save.mock.calls).toEqual([[{ mic: true }], [{ mic: true }]]);
});

test('joined before the kept choice is read: a rejoin keeps the microphone of that join', async () => {
  const p = fakePlatform();
  let read: (kept: MediaWish) => void = () => undefined;
  p.devices.load.mockReturnValue(new Promise<MediaWish>((r) => (read = r)));
  await mount(p, { rememberChoice: true });
  await press(R.preview.join);
  await connected(p, true);
  await act(async () => read({ mic: false, cam: true }));
  await act(async () => p.client.push({ status: 'dropped' }));
  p.client.connect.mockClear();
  await press(t.classroom.rejoin);
  await waitFor(() =>
    expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: true, cam: false }),
  );
});

test('shown off and joined, then allowed in the settings while it connects: it stays off', async () => {
  const p = fakePlatform(NO_CAM);
  let connect: (turns: JoinTurns) => void = () => undefined;
  p.client.connect.mockImplementation(() => new Promise((r) => (connect = r)));
  await mount(p, { rememberChoice: true });
  await press(R.permission.skip);
  await press(R.preview.join);
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await act(async () => connect(micWent('done')));
  expect(p.client.setCamera).not.toHaveBeenCalled();
  expect(p.devices.save.mock.calls).toEqual([[{ mic: true }]]);
});

test('joined before the kept choice is read: it is not written over', async () => {
  const p = fakePlatform();
  let read: (kept: MediaWish) => void = () => undefined;
  p.devices.load.mockReturnValue(new Promise<MediaWish>((r) => (read = r)));
  await mount(p, { rememberChoice: true });
  await press(R.preview.join);
  await act(async () => read({ mic: false, cam: false }));
  expect(p.devices.save.mock.calls).toEqual([[{ mic: false, cam: false }]]);
});
