import { act, screen } from '@testing-library/react-native';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { PreviewAnswer } from '../../../model/room-ports.types';
import { t } from '../../../../lib/i18n/i18n';
import { awayFor } from './camera-kit';
import { join, mount, press, watchPhone } from './mic-kit';

const R = t.mobileRoom;
let p: FakePlatform;
let open: jest.Mock<Promise<PreviewAnswer>>;

beforeEach(() => {
  watchPhone();
  p = fakePlatform();
  let streams = 0;
  open = jest.fn(async () => {
    streams += 1;
    return { streamUrl: `cam-${streams}`, stop: p.stopPreview };
  });
  p.openPreview = open;
});

test('back after a real absence: the old camera is let go and opened again', async () => {
  await mount(p);
  expect(await screen.findByTestId('preview-cam-1')).toBeTruthy();
  await awayFor(20);
  expect(await screen.findByTestId('preview-cam-2')).toBeTruthy();
  expect(p.stopPreview).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledTimes(2);
});

test('a moment away leaves the picture as it is', async () => {
  await mount(p);
  await screen.findByTestId('preview-cam-1');
  await awayFor(1);
  expect(screen.getByTestId('preview-cam-1')).toBeTruthy();
  expect(open).toHaveBeenCalledTimes(1);
});

test('a camera turned off there stays off', async () => {
  await mount(p);
  await screen.findByTestId('preview-cam-1');
  await press(R.controls.camera);
  await awayFor(60);
  expect(open).toHaveBeenCalledTimes(1);
});

test('still opening on the return: not opened twice', async () => {
  let opened: (camera: PreviewAnswer) => void = () => undefined;
  open.mockImplementationOnce(() => new Promise((done) => (opened = done)));
  await mount(p);
  await awayFor(60);
  await act(async () => opened({ streamUrl: 'cam-late', stop: p.stopPreview }));
  expect(screen.getByTestId('preview-cam-late')).toBeTruthy();
  expect(open).toHaveBeenCalledTimes(1);
});

test('once joined, the preview’s camera stays closed', async () => {
  await mount(p);
  await join(p, true);
  await awayFor(60);
  expect(open).toHaveBeenCalledTimes(1);
});
