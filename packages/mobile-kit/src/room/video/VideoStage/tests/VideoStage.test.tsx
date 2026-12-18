import { createVideoStore, type VideoStore } from '@ab/client-core/video';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { fakeExpoPlayer } from '../../tests/expo-player.mock';
import { VideoStage } from '../VideoStage';

const mockPlayer = fakeExpoPlayer();
jest.mock('expo-video', () => {
  const { createElement } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    useVideoPlayer: () => mockPlayer,
    VideoView: (props: { nativeControls: boolean; testID: string }) =>
      createElement(View, {
        testID: props.testID,
        accessibilityHint: String(props.nativeControls),
      }),
  };
});

const V = t.classroom.video;
const MP4 = { k: 'url' as const, u: 'https://cdn.example.com/lesson.mp4' };
const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };
const TEACHER = { identity: 't', role: 'teacher' as const };

const draw = (video: VideoStore) =>
  render(<VideoStage room={{ video, open: true, enabled: true }} />);

test('a direct link plays in the native player for everyone, with the leader’s controls', async () => {
  const video = createVideoStore(TEACHER, () => 0);
  video.open(MP4);
  await draw(video);
  expect((await screen.findByTestId('video-direct')).props.accessibilityHint).toBe('true');
  expect(mockPlayer.play).toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: V.pause }));
  expect(video.state.getState().on).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: V.stop }));
  expect(video.state.getState().source).toBeNull();
});

test('a link that cannot play says so; the leader can still stop it', async () => {
  const video = createVideoStore(TEACHER, () => 0);
  video.open(MP4);
  await draw(video);
  await screen.findByTestId('video-direct');
  await act(() => mockPlayer.fail());
  expect(screen.getByText(V.failed)).toBeTruthy();
  expect(screen.getByRole('button', { name: V.stop })).toBeTruthy();
});

test('a YouTube video says it plays on the web for now; a student gets no controls', async () => {
  const video = createVideoStore({ identity: 'g', role: 'guardian' }, () => 0);
  await act(() => video.receive({ t: 'open', s: YT, pos: 0 }, TEACHER));
  await draw(video);
  expect(screen.getByText(V.webOnly)).toBeTruthy();
  expect(screen.queryByRole('button', { name: V.stop })).toBeNull();
});
