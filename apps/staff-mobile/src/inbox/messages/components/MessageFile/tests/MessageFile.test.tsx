import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t, shape } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import {
  kind,
  openURL,
  PATH,
  pdfOpener,
  press,
  row,
  serveWith,
  show,
  SIGNED,
} from './message-file.testing';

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

test('a HEIC photo keeps «عرض صورة»: nothing is signed on render; the tap asks W6 and opens the signed URL', async () => {
  serve(async () => ({ url: SIGNED, mime: 'image/heic', expires_at: '2026-10-19T10:00:00Z' }));
  await show(row({ media_mime: 'image/heic' }));
  expect(mockApi.reads()).not.toContainEqual({ method: 'GET', path: PATH });
  await press(t.inbox.viewMedia.replace('{kind}', kind.image));
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: PATH });
  await waitFor(() => expect(openURL).toHaveBeenCalledWith(SIGNED));
});

test('the opener is a full touch target (docs/07: 44 pt)', async () => {
  serve(async () => null);
  await show(row({ media_mime: 'application/pdf' }));
  expect((await pdfOpener()).props.style).toMatchObject({ minHeight: shape.control.touch });
});

test('our sent PDF with no preview opens too and shows its name', async () => {
  serve(async () => ({ url: SIGNED, mime: 'application/pdf', expires_at: '2026-10-19T10:00:00Z' }));
  await show(
    row({ direction: 'outbound', media_mime: 'application/pdf', media_name: 'الجدول.pdf' }),
  );
  await fireEvent.press(await pdfOpener());
  expect(screen.getByText('الجدول.pdf')).toBeTruthy();
  await waitFor(() => expect(openURL).toHaveBeenCalledWith(SIGNED));
});

test('410: the file expired', async () => {
  serve(async () => {
    throw new ApiError(410, { code: 'media_expired' });
  });
  await show(row({ media_mime: 'audio/ogg' }));
  await press(t.inbox.playMedia.replace('{kind}', kind.audio));
  expect(await screen.findByText(t.inbox.mediaExpired)).toBeTruthy();
});

test('403: the label and «not allowed», no button left', async () => {
  serve(async () => {
    throw new ApiError(403, { code: 'media_forbidden' });
  });
  await show(row({ media_mime: 'application/pdf' }));
  await fireEvent.press(await pdfOpener());
  expect(await screen.findByText(`${kind.document} · ${t.inbox.mediaNotAllowed}`)).toBeTruthy();
  expect(
    screen.queryByRole('button', { name: t.inbox.viewMedia.replace('{kind}', kind.document) }),
  ).toBeNull();
});

test('another failure says so and keeps the button for another try', async () => {
  serve(async () => {
    throw new ApiError(500);
  });
  await show(row({ media_mime: 'application/pdf' }));
  await fireEvent.press(await pdfOpener());
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(
    screen.getByRole('button', { name: t.inbox.viewMedia.replace('{kind}', kind.document) }),
  ).toBeTruthy();
});
