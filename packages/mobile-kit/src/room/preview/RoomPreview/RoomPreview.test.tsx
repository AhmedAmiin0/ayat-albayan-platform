import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { RoomPreview } from './RoomPreview';
import type { RoomPreviewProps } from './RoomPreview.types';

const R = t.mobileRoom;
const C = R.controls;

const PreviewVideo = ({ streamUrl }: { streamUrl: string }) => <Text>{`video ${streamUrl}`}</Text>;

const preview = (part: Partial<RoomPreviewProps['preview']> = {}) => ({
  camera: { state: 'off' as const, streamUrl: null },
  on: { mic: true, cam: false },
  refusal: null,
  toggleMic: jest.fn(),
  toggleCam: jest.fn(),
  allow: jest.fn(),
  openSettings: jest.fn(),
  revive: jest.fn(),
  ...part,
});

const draw = (shown: RoomPreviewProps['preview'], onJoin = jest.fn()) =>
  render(<RoomPreview PreviewVideo={PreviewVideo} preview={shown} remembers onJoin={onJoin} />);

test('with a stream: the video, no recording claim, the toggles and joining', async () => {
  const shown = preview({ camera: { state: 'on', streamUrl: 'cam-1' } });
  const onJoin = jest.fn();
  await draw(shown, onJoin);
  expect(screen.getByText('video cam-1')).toBeTruthy();
  expect(screen.queryByText(t.classroom.recordedNotice)).toBeNull();
  expect(screen.queryByTestId(/^room-notice-/)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: C.mute }));
  await fireEvent.press(screen.getByRole('button', { name: C.camera }));
  await fireEvent.press(screen.getByRole('button', { name: R.preview.join }));
  expect(shown.toggleMic).toHaveBeenCalledTimes(1);
  expect(shown.toggleCam).toHaveBeenCalledTimes(1);
  expect(onJoin).toHaveBeenCalledTimes(1);
});

test('no stream: the camera-off words, and the notice asks the phone again', async () => {
  const shown = preview({ refusal: { devices: 'cam', why: 'denied' } });
  await draw(shown);
  expect(screen.getByText(R.preview.camOff)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: R.permission.allowCam }));
  expect(shown.allow).toHaveBeenCalledTimes(1);
});

test('«انضم» stays under the part that scrolls, so a notice never pushes it off', async () => {
  await draw(preview({ refusal: { devices: 'both', why: 'blocked' } }));
  const scrolls = within(screen.getByTestId('room-preview-scroll'));
  expect(scrolls.getByTestId('room-notice-both-blocked')).toBeTruthy();
  expect(scrolls.queryByRole('button', { name: R.preview.join })).toBeNull();
  expect(screen.getByRole('button', { name: R.preview.join })).toBeTruthy();
});

test('large text on a short phone: the notice first, the camera lower, a bar that shows', async () => {
  await draw(preview({ refusal: { devices: 'both', why: 'blocked' } }));
  expect(screen.getByTestId('room-preview-camera')).toHaveStyle({ minHeight: 96 });
  expect(screen.getByTestId('room-preview-scroll').props.persistentScrollbar).toBe(true);
  const order = screen.getAllByTestId(/^room-(notice-|preview-camera)/);
  expect(order.map((part) => part.props.testID)).toEqual([
    'room-notice-both-blocked',
    'room-preview-camera',
  ]);
});

test('without a notice the camera keeps its height', async () => {
  await draw(preview());
  expect(screen.getByTestId('room-preview-camera')).toHaveStyle({ minHeight: 160 });
});
