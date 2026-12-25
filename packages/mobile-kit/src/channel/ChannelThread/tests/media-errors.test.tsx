import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '../../../lib/i18n/i18n';
import type { ChannelMediaPort, ChannelPickedFile } from '../../media-port';
import { channelPage } from '../../testing/channel-fixtures';
import { file, openThread } from './media.fixture';

// A file that never leaves the phone: said once, in its own words, and gone at the next try.
const mockApi = mockCall();
jest.mock('../../../lib/http/api', () => ({
  ...jest.requireActual('../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.studentChannel;
beforeEach(() => {
  mockApi.reset();
  mockApi.onRead(() => channelPage());
  mockApi.onWrite(() => new Promise(() => undefined));
});

const uploads = () => mockApi.writes().filter((w) => w.path.endsWith('/upload-url'));
const attach = async (source: string) => {
  await fireEvent.press(await screen.findByRole('button', { name: c.media.attach }));
  await fireEvent.press(screen.getByRole('button', { name: source }));
};

test('a file the phone cannot read says so and sends nothing; the next pick clears it', async () => {
  const pickPdf = jest.fn<Promise<ChannelPickedFile | null>, []>();
  pickPdf.mockRejectedValueOnce(new Error('unreadable')).mockResolvedValueOnce(null);
  await openThread({ pickPdf });
  await attach(c.media.document);
  expect(await screen.findByText(c.media.failed)).toBeTruthy();
  expect(uploads()).toEqual([]);
  await attach(c.media.document);
  await waitFor(() => expect(screen.queryByText(c.media.failed)).toBeNull());
});

test('a PDF over its cap is refused before it is read, with the cap of a PDF', async () => {
  const read = jest.fn(async () => file({ mime: 'application/pdf', name: 'خطة.pdf' }));
  const pickPdf: ChannelMediaPort['pickPdf'] = async (check) => {
    check({ mime: 'application/pdf', name: 'خطة.pdf', size: 15 * 1024 * 1024 + 1 });
    return read();
  };
  await openThread({ pickPhoto: async () => file({ size: 11 * 1024 * 1024 }), pickPdf });
  await attach(c.media.gallery);
  expect(await screen.findByText(c.media.tooLarge.replace('{n}', '10'))).toBeTruthy();
  await attach(c.media.document);
  expect(await screen.findByText(c.media.tooLarge.replace('{n}', '15'))).toBeTruthy();
  expect(read).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toHaveProp('accessibilityLiveRegion', 'polite');
  expect(uploads()).toEqual([]);
});

test('backing out of the next pick clears an earlier upload’s error', async () => {
  await openThread({
    pickPhoto: async () => file({ mime: 'text/plain' }),
    pickPdf: async () => null,
  });
  await attach(c.media.gallery);
  expect(await screen.findByText(c.media.badType)).toBeTruthy();
  await attach(c.media.document);
  await waitFor(() => expect(screen.queryByText(c.media.badType)).toBeNull());
});

const recordNote = async () => {
  await fireEvent.press(await screen.findByRole('button', { name: c.media.record }));
  expect(await screen.findByText(c.media.recording)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: c.send }));
};

test('a voice note sent after a pick that failed clears its error', async () => {
  const note = file({ mime: 'audio/mp4', name: 'voice.m4a', durationMs: 1000 });
  const recorder = { start: async () => true, stop: async () => note, cancel: jest.fn() };
  const pickPdf = () => Promise.reject(new Error('unreadable'));
  await openThread({ pickPdf, recorder });
  await attach(c.media.document);
  expect(await screen.findByText(c.media.failed)).toBeTruthy();
  await recordNote();
  await waitFor(() => expect(uploads()).toHaveLength(1));
  expect(screen.queryByText(c.media.failed)).toBeNull();
});

test('a voice note the phone cannot read says so and sends nothing; the next one clears it', async () => {
  const stop = jest.fn<Promise<ChannelPickedFile | null>, []>();
  stop.mockRejectedValueOnce(new Error('unreadable')).mockResolvedValueOnce(null);
  await openThread({ recorder: { start: async () => true, stop, cancel: jest.fn() } });
  await recordNote();
  expect(await screen.findByText(c.media.failed)).toBeTruthy();
  expect(screen.queryByText(c.media.recording)).toBeNull();
  expect(uploads()).toEqual([]);
  await recordNote();
  await waitFor(() => expect(screen.queryByText(c.media.failed)).toBeNull());
});

test('a second tap while the picker is open is ignored: backing out then says nothing', async () => {
  let backOut: (file: null) => void = () => undefined;
  const pickPdf = jest.fn<Promise<ChannelPickedFile | null>, []>();
  pickPdf.mockReturnValueOnce(new Promise((resolve) => (backOut = resolve)));
  pickPdf.mockRejectedValueOnce(new Error('another pick is already open'));
  await openThread({ pickPdf });
  await attach(c.media.document);
  await attach(c.media.document);
  await act(async () => backOut(null));
  expect(screen.queryByText(c.media.failed)).toBeNull();
  expect(pickPdf).toHaveBeenCalledTimes(1);
  await attach(c.media.document);
  expect(await screen.findByText(c.media.failed)).toBeTruthy();
});

test('a voice note is sent even while a picker never answered', async () => {
  const note = file({ mime: 'audio/mp4', name: 'voice.m4a', durationMs: 1000 });
  const recorder = { start: async () => true, stop: async () => note, cancel: jest.fn() };
  await openThread({ pickPdf: () => new Promise(() => undefined), recorder });
  await attach(c.media.document);
  await recordNote();
  await waitFor(() => expect(uploads()).toHaveLength(1));
});
