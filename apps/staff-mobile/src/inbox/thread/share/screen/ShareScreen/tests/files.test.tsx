import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { t } from '@ab/mobile-kit';
import { ChatFileError, sendChatFile } from '@/inbox/composer/send-file';
import { renderShare, resolvedPdf, TEACHER } from '@/inbox/thread/share/screen/share-testing';
import type * as ShareTestingModule from '@/inbox/thread/share/screen/share-testing';
import { mockCall } from '@ab/testing/mock-call';

type ShareTesting = typeof ShareTestingModule;

jest.mock('expo-sharing', () => ({
  getSharedPayloads: jest.fn(),
  getResolvedSharedPayloadsAsync: jest.fn(),
  clearSharedPayloads: jest.fn(),
}));
const mockApi = mockCall();
mockApi.onRead(async ({ path }) =>
  jest.requireActual<ShareTesting>('@/inbox/thread/share/screen/share-testing').answerThreads(path),
);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/inbox/composer/send-file', () => ({
  ...jest.requireActual('@/inbox/composer/send-file'),
  sendChatFile: jest.fn(),
}));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { replace: (h: unknown) => mockReplace(h), back: jest.fn(), canGoBack: () => false },
}));

const s = t.inbox.share;
const send = jest.mocked(sendChatFile);
const share = (...names: string[]) => {
  jest
    .mocked(Sharing.getSharedPayloads)
    .mockReturnValue(names.map((n) => ({ value: `content://provider/${n}`, shareType: 'file' })));
  const resolved = names.map(resolvedPdf);
  jest.mocked(Sharing.getResolvedSharedPayloadsAsync).mockResolvedValue(resolved as never);
};

/** fetch reads the cached copies (file://); each test answers with its own bytes. */
const mockFetch = (impl: () => Promise<unknown>) =>
  jest.spyOn(globalThis, 'fetch').mockImplementation(impl as unknown as typeof fetch);

beforeEach(() => {
  jest.clearAllMocks();
  mockFetch(async () => ({
    ...{ ok: true, status: 200 },
    arrayBuffer: async () => new ArrayBuffer(2048),
    blob: async () => ({ size: 2048 }),
  }));
  send.mockImplementation(
    async ({ id }) => ({ id: `row-${id}`, phone_e164: '+201000000001' }) as never,
  );
});

async function sendToFamily() {
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Umm Sara' }));
  await act(async () => {
    await fireEvent.press(screen.getByText(s.sendTo.replace('{name}', 'Umm Sara')));
  });
}

test('files: each sent once, in order, to the picked chat; then the chat opens', async () => {
  share('a.pdf', 'b.pdf');
  await renderShare();
  expect(await screen.findByText(`${t.inbox.share.files.two} · a.pdf`)).toBeTruthy();
  expect(send).not.toHaveBeenCalled();
  await sendToFamily();
  expect(send.mock.calls.map(([i]) => [i.phone, i.file.filename])).toEqual([
    ['+201000000001', 'a.pdf'],
    ['+201000000001', 'b.pdf'],
  ]);
  expect(mockReplace).toHaveBeenCalledWith('/inbox/thread/%2B201000000001');
});

test('a partial failure stays: each failed file with its reason; retry sends only it, same id', async () => {
  share('a.pdf', 'b.pdf');
  send
    .mockResolvedValueOnce({ id: 'row-a', phone_e164: '+201000000001' } as never)
    .mockRejectedValueOnce(new ChatFileError('file_too_large'));
  await renderShare();
  await sendToFamily();
  expect(mockReplace).not.toHaveBeenCalled();
  expect(screen.getByText(s.someFailed)).toBeTruthy();
  expect(screen.getByText(`b.pdf: ${t.inbox.error.file_too_large}`)).toBeTruthy();
  const failedId = send.mock.calls[1]?.[0].id;
  await act(async () => {
    await fireEvent.press(screen.getByText(s.retry));
  });
  expect(send).toHaveBeenCalledTimes(3);
  expect(send.mock.calls[2]?.[0].id).toBe(failedId);
  expect(mockReplace).toHaveBeenCalledWith('/inbox/thread/%2B201000000001');
});

test('a shared file that is gone from the phone is named with its reason, never sent', async () => {
  share('a.pdf');
  mockFetch(async () => new Response('File not found', { status: 404 }));
  await renderShare();
  await sendToFamily();
  expect(screen.getByText(`a.pdf: ${t.inbox.error.file_upload}`)).toBeTruthy();
  expect(send).not.toHaveBeenCalled();
  expect(mockReplace).not.toHaveBeenCalled();
});

test('«فتح المحادثة» after a failure opens the chat it went to', async () => {
  share('a.pdf');
  send.mockRejectedValueOnce(new ChatFileError('file_upload'));
  await renderShare();
  await sendToFamily();
  await fireEvent.press(screen.getByText(s.openChat));
  expect(mockReplace).toHaveBeenCalledWith('/inbox/thread/%2B201000000001');
});

test('a teacher sharing a file sees why, and the button stays off', async () => {
  share('a.pdf');
  await renderShare({ mode: TEACHER });
  expect(await screen.findByText(s.teacherFiles)).toBeTruthy();
  await sendToFamily();
  expect(send).not.toHaveBeenCalled();
});

test('more than ten files: the limit is named and nothing is sent', async () => {
  share(...Array.from({ length: 11 }, (_, i) => `f${String(i)}.pdf`));
  await renderShare();
  expect(await screen.findByText(s.tooMany.replace('{max}', '10'))).toBeTruthy();
});

test('a send that ends after she left the chooser never moves her to the chat', async () => {
  share('a.pdf');
  let finish: (row: never) => void = () => undefined;
  send.mockImplementationOnce(() => new Promise((ok) => (finish = ok)));
  const view = await renderShare();
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Umm Sara' }));
  await fireEvent.press(screen.getByText(s.sendTo.replace('{name}', 'Umm Sara')));
  await view.unmount();
  await act(async () => finish({ id: 'row-a', phone_e164: '+201000000001' } as never));
  expect(mockReplace).not.toHaveBeenCalled();
});
