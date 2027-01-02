import { screen } from '@testing-library/react-native';
import { CREDS, fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { PreviewAnswer } from '../../../model/room-ports.types';
import { t } from '../../../../lib/i18n/i18n';
import { later } from './camera-kit';
import { camShown, mount, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
const P = R.preview;
let p: FakePlatform;
let open: jest.Mock<Promise<PreviewAnswer>>;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
  open = jest.fn(async () => ({ streamUrl: 'cam-1', stop: p.stopPreview }));
  p.openPreview = open;
});

test('while it opens, the preview says so and its button is on', async () => {
  const answer = later<PreviewAnswer>(open);
  await mount(p);
  expect(await screen.findByText(R.cam.opening)).toBeTruthy();
  expect(screen.queryByText(P.camOff)).toBeNull();
  expect(camShown(true)).toBeTruthy();
  await answer({ streamUrl: 'cam-1', stop: p.stopPreview });
  expect(screen.getByTestId('preview-cam-1')).toBeTruthy();
  expect(screen.queryByText(R.cam.opening)).toBeNull();
});

test('closed by hand: «closed» beside a button that is off', async () => {
  await mount(p);
  await press(R.controls.camera);
  expect(screen.getByText(P.camOff)).toBeTruthy();
  expect(camShown(false)).toBeTruthy();
});

test('it cannot open: said, its button off, and pressing it tries again', async () => {
  open.mockResolvedValueOnce(null);
  await mount(p);
  expect(await screen.findByText(R.cam.failedPreview)).toBeTruthy();
  expect(screen.queryByText(P.camOff)).toBeNull();
  expect(camShown(false)).toBeTruthy();
  expect(p.reportCamOff.mock.calls).toEqual([['failed']]);
  await press(R.controls.camera);
  expect(await screen.findByTestId('preview-cam-1')).toBeTruthy();
  expect(camShown(true)).toBeTruthy();
  expect(open).toHaveBeenCalledTimes(2);
});

test('the new try says that it opens, its button on, until the phone answers', async () => {
  open.mockResolvedValueOnce(null);
  await mount(p);
  await screen.findByText(R.cam.failedPreview);
  const answer = later<PreviewAnswer>(open);
  await press(R.controls.camera);
  expect(screen.getByText(R.cam.opening)).toBeTruthy();
  expect(screen.queryByText(R.cam.failedPreview)).toBeNull();
  expect(camShown(true)).toBeTruthy();
  await answer(null);
  expect(screen.getByText(R.cam.failedPreview)).toBeTruthy();
});

test('joined after that: with the camera off, as it was shown', async () => {
  open.mockResolvedValue(null);
  await mount(p);
  await screen.findByText(R.cam.failedPreview);
  await press(P.join);
  expect(p.client.connect).toHaveBeenCalledWith(CREDS, { mic: true, cam: false });
});

test('an iPhone that refuses it: the way to the settings, and the reason alone reported', async () => {
  open.mockResolvedValue('refused');
  await mount(p);
  expect(await screen.findByText(R.permission.camBlockedIos)).toBeTruthy();
  expect(camShown(false)).toBeTruthy();
  expect(p.reportCamOff.mock.calls).toEqual([['blocked']]);
});

test('closed or joined while it opens: it is let go once it answers', async () => {
  const answer = later<PreviewAnswer>(open);
  await mount(p);
  await press(R.controls.camera);
  await answer({ streamUrl: 'cam-late', stop: p.stopPreview });
  expect(p.stopPreview).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId('preview-cam-late')).toBeNull();
  expect(screen.getByText(P.camOff)).toBeTruthy();
});
