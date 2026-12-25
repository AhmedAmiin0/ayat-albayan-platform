import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { pickChatFile } from '@/inbox/composer/send-file';
import type * as SendFile from '@/inbox/composer/send-file';
import { MINE, REPLIES } from '@/inbox/saved-replies/testing/fixtures';
import { SavedRepliesSheet } from '@/inbox/saved-replies/components/SavedRepliesSheet/SavedRepliesSheet';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const mockUpload = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl: mockUpload }) } },
}));
jest.mock('@/inbox/composer/send-file', () => ({
  ...jest.requireActual('@/inbox/composer/send-file'),
  pickChatFile: jest.fn(),
}));

const onPick = jest.fn();
async function openMine() {
  await renderWithQuery(<SavedRepliesSheet onClose={jest.fn()} onPick={onPick} />);
  await screen.findByRole('button', { name: 'ترحيب' });
  await fireEvent.press(screen.getByRole('button', { name: t.savedReplies.manage }));
}
const field = (label: string) => screen.getByLabelText(label);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockApi.onRead(() => REPLIES);
  mockApi.onWrite(() => MINE);
  mockUpload.mockResolvedValue({ data: {}, error: null });
});

test('edit keeps the file untouched unless it changed; a new file is uploaded first', async () => {
  jest.mocked(pickChatFile).mockResolvedValue({
    mime: 'application/pdf',
    bytes: new ArrayBuffer(3),
    size: 3,
    filename: 'جدول.pdf',
  });
  mockApi.onWrite(async ({ method: _m, path }) =>
    path === '/saved-replies/attachment-upload-url'
      ? { bucket: 'wa-media', path: 'saved/s1/x.pdf', token: 'tok', signed_url: 'u' }
      : MINE,
  );
  await openMine();
  await fireEvent.press(
    screen.getByRole('button', { name: t.savedReplies.editReply.replace('{title}', MINE.title) }),
  );
  await fireEvent.changeText(field(t.savedReplies.fieldTitle), 'متابعة ٢');
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.attachPdf }));
  await screen.findByTestId('saved-reply-chip');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes().at(-1)).toEqual({
      method: 'PATCH',
      path: `/saved-replies/${MINE.id}`,
      body: {
        title: 'متابعة ٢',
        body: MINE.body,
        attachment: { path: 'saved/s1/x.pdf', name: 'جدول.pdf' },
      },
    }),
  );
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/saved-replies/attachment-upload-url',
    body: { mime: 'application/pdf', size: 3 },
  });
});

test('«حفظ» waits while the file is uploading (the reply is never saved without it)', async () => {
  let finish: (v: unknown) => void = () => undefined;
  jest.mocked(pickChatFile).mockResolvedValue({
    mime: 'application/pdf',
    bytes: new ArrayBuffer(3),
    size: 3,
    filename: 'جدول.pdf',
  });
  mockApi.onWrite(({ method: _m, path }) =>
    path === '/saved-replies/attachment-upload-url'
      ? new Promise((resolve) => (finish = resolve))
      : Promise.resolve(MINE),
  );
  await openMine();
  await fireEvent.press(
    screen.getByRole('button', { name: t.savedReplies.editReply.replace('{title}', MINE.title) }),
  );
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.attachPdf }));
  await screen.findByText(t.savedReplies.attachUploading);
  expect(
    screen.getByRole('button', { name: t.common.save }).props.accessibilityState,
  ).toMatchObject({ disabled: true });
  finish({ bucket: 'wa-media', path: 'saved/s1/x.pdf', token: 'tok', signed_url: 'u' });
  await screen.findByTestId('saved-reply-chip');
  expect(
    screen.getByRole('button', { name: t.common.save }).props.accessibilityState,
  ).toMatchObject({ disabled: false });
});

test('a file the phone cannot read says so; nothing is uploaded, no file joins the reply', async () => {
  const real = jest.requireActual<typeof SendFile>('@/inbox/composer/send-file');
  jest.mocked(pickChatFile).mockImplementation(real.pickChatFile);
  const picked = { uri: 'file:///gone.pdf', name: 'جدول.pdf', lastModified: 0 };
  jest
    .mocked(DocumentPicker.getDocumentAsync)
    .mockResolvedValueOnce({ canceled: false, assets: [picked] });
  const gone = new Response('File not found', { status: 404 });
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(gone);
  await openMine();
  await fireEvent.press(
    screen.getByRole('button', { name: t.savedReplies.editReply.replace('{title}', MINE.title) }),
  );
  await fireEvent.press(screen.getByRole('button', { name: t.inbox.composer.attachPdf }));
  expect(await screen.findByText(t.savedReplies.errors.generic)).toBeTruthy();
  expect(screen.queryByTestId('saved-reply-chip')).toBeNull();
  expect(mockApi.writes()).toEqual([]);
});
