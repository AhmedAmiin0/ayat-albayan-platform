import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { pickFile } from './pick-file';
import { UploadBox } from './UploadBox';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/http/upload-slot', () => ({ uploadSigned: async () => ({ error: null }) }));
jest.mock('./pick-file', () => ({
  ...jest.requireActual('./pick-file'),
  pickFile: jest.fn(),
}));

const F = t.lessonFiles;
const signed = { bucket: 'lesson-files', path: 'l1/a.pdf', token: 't', signedUrl: 'https://s.t' };
const stored = {
  ...{ id: 'f1', lesson_id: 'l1', kind: 'homework', title: 'واجب', mime: 'application/pdf' },
  ...{ size: 3, media: 'pdf', visible_to_family: true, created_at: '2026-11-16T17:00:00.000Z' },
};

test('a file the phone cannot read says so; backing out of the next pick clears it', async () => {
  jest.mocked(pickFile).mockRejectedValueOnce(new Error('unreadable')).mockResolvedValueOnce(null);
  await renderWithQuery(<UploadBox lessonId="l1" />);
  const document = screen.getByRole('button', { name: F.sources.document });
  await fireEvent.press(document);
  expect(await screen.findByText(F.uploadFailed)).toBeOnTheScreen();
  await fireEvent.press(document);
  await waitFor(() => expect(screen.queryByText(F.uploadFailed)).toBeNull());
});

test('the next pick clears an earlier upload’s «done», so a back-out never claims it', async () => {
  mockApi.onWrite(({ path }) => (path.endsWith('/upload-url') ? signed : stored));
  const pdf = { name: 'واجب.pdf', mime: 'application/pdf', size: 3, body: new ArrayBuffer(3) };
  jest.mocked(pickFile).mockResolvedValueOnce(pdf).mockResolvedValueOnce(null);
  await renderWithQuery(<UploadBox lessonId="l1" />);
  const document = screen.getByRole('button', { name: F.sources.document });
  await fireEvent.press(document);
  expect(await screen.findByText(F.uploaded)).toBeOnTheScreen();
  await fireEvent.press(document);
  await waitFor(() => expect(screen.queryByText(F.uploaded)).toBeNull());
});
