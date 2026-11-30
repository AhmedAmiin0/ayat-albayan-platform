import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { MessageFile } from '@/inbox/messages/components/MessageFile/MessageFile';
import { message, PHONE } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const pdf = message({
  id: 'f1',
  direction: 'inbound',
  body: null,
  media_mime: 'application/pdf',
  media_name: 'خطة الحفظ.pdf',
});
const name = t.inbox.download.label.replace('{name}', 'خطة الحفظ.pdf');
const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(async ({ path }) =>
    path.includes('/pdf/')
      ? { url: 'https://storage.test/pdf/f1/1.jpg', expires_at: '', page: 1, pages: 2, bytes: 2048 }
      : { url: 'https://storage.test/f1.pdf?download=x', mime: 'application/pdf', expires_at: '' },
  );
  openURL.mockReset().mockResolvedValue(true);
});

test('the PDF card’s «تنزيل»: a family’s PDF shows page 1 (never the file itself), then it asks ?download=1 and opens it', async () => {
  await renderWithQuery(<MessageFile message={pdf} phone={PHONE} />);
  expect(await screen.findByTestId('pdf-thumb-f1')).toBeTruthy();
  expect(
    mockApi
      .reads()
      .map((r): [string] => [r.path])
      .map(([p]) => p),
  ).toEqual(['/threads/%2B966552147730/messages/f1/pdf/1']);
  await fireEvent.press(screen.getByRole('button', { name }));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/threads/%2B966552147730/messages/f1/file?download=1',
  });
  await waitFor(() =>
    expect(openURL).toHaveBeenCalledWith('https://storage.test/f1.pdf?download=x'),
  );
});

test('a teacher: today’s «غير مسموح» label and no «تنزيل»', async () => {
  await renderWithQuery(
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't1' }}>
      <MessageFile message={pdf} phone={PHONE} />
    </ThreadModeProvider>,
  );
  expect(screen.queryByRole('button', { name })).toBeNull();
  expect(screen.getByText(`${t.inbox.media.document} · ${t.inbox.mediaNotAllowed}`)).toBeTruthy();
});
