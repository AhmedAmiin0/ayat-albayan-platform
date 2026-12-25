import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { pickFile } from '@/core/lib/receipts/pick-file';
import { renderWithQuery } from '@/test/query';
import { UploadBox } from './UploadBox';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/http/upload-slot', () => ({ uploadSigned: async () => ({ error: null }) }));
jest.mock('@/core/lib/receipts/pick-file', () => ({
  ...jest.requireActual('@/core/lib/receipts/pick-file'),
  pickFile: jest.fn(),
}));

const F = t.lessonFiles;
const signed = { bucket: 'lesson-files', path: 'l1/a.pdf', token: 't', signedUrl: 'https://s.t' };
const stored = {
  ...{ id: 'f1', lesson_id: 'l1', kind: 'homework', title: 'واجب', mime: 'application/pdf' },
  ...{ size: 3, media: 'pdf', visible_to_family: true, created_at: '2026-11-16T17:00:00.000Z' },
};

const pdf = { name: 'واجب.pdf', mime: 'application/pdf', size: 3, body: new ArrayBuffer(3) };
const FILES = '/lessons/l1/files';
const paths = () => mockApi.writes().map((w) => w.path);
const open = () => renderWithQuery(<UploadBox lessonId="l1" />);
const pick = () => fireEvent.press(screen.getByRole('button', { name: F.sources.document }));

beforeEach(() => {
  mockApi.reset();
  mockApi.onWrite(({ path }) => (path.endsWith('/upload-url') ? signed : stored));
  jest.mocked(pickFile).mockReset();
});

test('a file the phone cannot read says so; backing out of the next pick clears it', async () => {
  jest.mocked(pickFile).mockRejectedValueOnce(new Error('unreadable')).mockResolvedValueOnce(null);
  await open();
  await pick();
  expect(await screen.findByText(F.uploadFailed)).toBeOnTheScreen();
  await pick();
  await waitFor(() => expect(screen.queryByText(F.uploadFailed)).toBeNull());
  expect(paths()).toEqual([]);
});

test('a file is sent once; the next pick clears its «done», so a back-out never claims it', async () => {
  jest.mocked(pickFile).mockResolvedValueOnce(pdf).mockResolvedValueOnce(null);
  await open();
  await pick();
  expect(await screen.findByText(F.uploaded)).toBeOnTheScreen();
  expect(paths()).toEqual([`${FILES}/upload-url`, FILES]);
  await pick();
  await waitFor(() => expect(screen.queryByText(F.uploaded)).toBeNull());
});

test('a file over 25 MB is refused with its reason and never sent', async () => {
  jest.mocked(pickFile).mockResolvedValueOnce({ ...pdf, size: 25 * 1024 * 1024 + 1 });
  await open();
  await pick();
  expect(await screen.findByText(F.tooLarge)).toBeOnTheScreen();
  expect(paths()).toEqual([]);
});

test('an upload the server refuses says so', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('down')));
  jest.mocked(pickFile).mockResolvedValueOnce(pdf);
  await open();
  await pick();
  expect(await screen.findByText(F.uploadFailed)).toBeOnTheScreen();
});

test('a second tap while the picker is open is ignored: backing out then says nothing', async () => {
  let backOut: (file: null) => void = () => undefined;
  jest
    .mocked(pickFile)
    .mockReturnValueOnce(new Promise((resolve) => (backOut = resolve)))
    .mockRejectedValueOnce(new Error('another pick is already open'));
  await open();
  await pick();
  await pick();
  await act(async () => backOut(null));
  expect(screen.queryByText(F.uploadFailed)).toBeNull();
  expect(pickFile).toHaveBeenCalledTimes(1);
});
