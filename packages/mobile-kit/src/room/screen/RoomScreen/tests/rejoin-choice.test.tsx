import { act, screen, waitFor } from '@testing-library/react-native';
import { CREDS, fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { allow, connected, join, mount, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const NO_MIC: CamMicAnswer = { mic: 'denied', cam: 'granted' };
let p: FakePlatform;

beforeEach(() => {
  watchPhone();
  p = fakePlatform(NO_MIC, NO_MIC);
});

async function rejoin() {
  await act(async () => p.client.push({ status: 'dropped' }));
  p.client.connect.mockClear();
  await press(t.classroom.rejoin);
}

test('a rejoin uses what «انضم» confirmed, not the choice kept from an earlier lesson', async () => {
  p.devices.load.mockResolvedValue({ mic: false, cam: true });
  await allow(p, { rememberChoice: true });
  p.media.askMic.mockResolvedValue('granted');
  await press(R.mic.allow);
  await join(p, true);
  await rejoin();
  await waitFor(() =>
    expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: true, cam: true }),
  );
});

test('from the push, the mic turned off in the preview: a rejoin keeps it off', async () => {
  await allow(p, { direct: true });
  p.media.askMic.mockResolvedValue('granted');
  await press(R.mic.allow);
  await press(R.controls.mute);
  await join(p, false);
  await rejoin();
  await waitFor(() =>
    expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: false, cam: true }),
  );
});

test('the staff room still shows the preview on a rejoin', async () => {
  p = fakePlatform();
  await mount(p);
  await join(p, true);
  await rejoin();
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(p.client.connect).not.toHaveBeenCalled();
});

test('from the push, the permissions skipped: straight in, and the room says the mic is off', async () => {
  await mount(p, { direct: true });
  await press(R.permission.skip);
  await waitFor(() =>
    expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: false, cam: false }),
  );
  await connected(p, false);
  expect(await screen.findByTestId('room-mic-denied')).toBeTruthy();
});
