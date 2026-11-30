import { screen, waitFor } from '@testing-library/react-native';
import { useAudioPlayer } from 'expo-audio';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { MessageBubble } from '@/inbox/messages/components/MessageBubble';
import { PHONE } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { mockCall } from '@ab/testing/mock-call';
import { kind, openURL, PATH, press, row, serveWith, show, SIGNED } from './message-file.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-audio', () => {
  const player = {
    play: jest.fn(),
    pause: jest.fn(),
    seekTo: jest.fn(),
    setPlaybackRate: jest.fn(),
  };
  const status = {
    playing: false,
    currentTime: 0,
    duration: 12,
    didJustFinish: false,
    isLoaded: true,
    isBuffering: false,
  };
  return {
    useAudioPlayer: jest.fn(() => player),
    useAudioPlayerStatus: jest.fn(() => status),
    setAudioModeAsync: jest.fn(async () => undefined),
  };
});
jest.mock('expo-video', () => {
  const { createElement } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const player = {
    play: jest.fn(),
    pause: jest.fn(),
    status: 'loading',
    addListener: jest.fn(() => ({ remove: jest.fn() })),
  };
  return {
    useVideoPlayer: jest.fn(() => player),
    VideoView: (props: { testID?: string }) => createElement(View, { testID: props.testID }),
  };
});

const serve = serveWith(mockApi);

beforeEach(() => {
  mockApi.reset('read');
  openURL.mockReset().mockResolvedValue(true);
});

test('a voice note plays inside the bubble, never in another app', async () => {
  serve(async () => ({ url: SIGNED, mime: 'audio/ogg', expires_at: '2026-10-19T10:00:00Z' }));
  await show(row({ media_mime: 'audio/ogg; codecs=opus' }));
  expect(screen.getByTestId('audio-player')).toBeTruthy();
  await press(t.inbox.playMedia.replace('{kind}', kind.audio));
  await waitFor(() => expect(useAudioPlayer).toHaveBeenCalledWith(SIGNED));
  expect(screen.getByText('0:12')).toBeTruthy();
  expect(openURL).not.toHaveBeenCalled();
});

test('a video is a tile in the bubble and plays full screen, never inline', async () => {
  serve(async () => ({ url: SIGNED, mime: 'video/mp4', expires_at: '2026-10-19T10:00:00Z' }));
  await show(row({ media_mime: 'video/mp4' }));
  expect(screen.getByTestId('video-tile')).toBeTruthy();
  expect(screen.queryByTestId('video-player')).toBeNull();
  await press(t.inbox.playMedia.replace('{kind}', kind.video));
  expect(await screen.findByTestId('video-viewer')).toBeTruthy();
});

test('teacher mode: the label only, and no request', async () => {
  await renderWithQuery(
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't1' }}>
      <MessageBubble message={row({ media_mime: 'audio/ogg' })} phone={PHONE} />
    </ThreadModeProvider>,
  );
  expect(screen.getByText(`${kind.audio} · ${t.inbox.mediaNotAllowed}`)).toBeTruthy();
  expect(
    screen.queryByRole('button', { name: t.inbox.playMedia.replace('{kind}', kind.audio) }),
  ).toBeNull();
  expect(mockApi.reads()).not.toContainEqual({ method: 'GET', path: PATH });
});

test('a file type we do not keep (a zip) keeps its plain label line', async () => {
  await show(row({ media_mime: 'application/zip' }));
  expect(screen.getByText(`${kind.document} · ${t.inbox.mediaNotDownloaded}`)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});
