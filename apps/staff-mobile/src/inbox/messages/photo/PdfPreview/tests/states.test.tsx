import type { MessageView } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { MessageFile } from '@/inbox/messages/components/MessageFile';
import { PHONE } from '@/inbox/shared/thread-fixtures';
import { pdfDoc, pdfPage, pdfPath } from '@/inbox/messages/photo/photo-test-kit';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

// The PDF card's states (review 2026-10-30): every PDF shows page 1 as WhatsApp,
// a spinner until the image itself loads, the page's own shape, and a retry that keeps the card.
const serve = (first: () => Promise<unknown>) =>
  mockApi.onRead(async ({ path }) =>
    path === pdfPath(1) ? first() : pdfPage(Number(path.split('/').pop())),
  );
const calls = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .filter(([p]) => p === pdfPath(1)).length;
const show = (row: MessageView = pdfDoc()) =>
  renderWithQuery(<MessageFile message={row} phone={PHONE} />);
const thumb = () => screen.getByTestId('pdf-thumb-d1');
/** The thumb's image has loaded, at this size. */
const load = (source: { width: number; height: number }) =>
  fireEvent(thumb(), 'load', { nativeEvent: { source } });

beforeEach(() => mockApi.reset('read'));

test.each([
  [
    'an echo (sent from the phone, no staff behind it)',
    pdfDoc({ direction: 'outbound', sender_name: null }),
  ],
  [
    'a forward (it may be a family’s file)',
    pdfDoc({ direction: 'outbound', sender_name: 'Amal', forwarded: true }),
  ],
  ['one staff sent', pdfDoc({ direction: 'outbound', sender_name: 'Amal' })],
])('%s shows page 1 with no tap; a tap opens the viewer and asks nothing more', async (_, row) => {
  serve(async () => pdfPage(1));
  await show(row);
  expect(await screen.findByTestId('pdf-thumb-d1')).toBeTruthy();
  expect(screen.getByTestId('pdf-d1').props.accessibilityHint).toBeUndefined();
  await fireEvent.press(screen.getByTestId('pdf-d1'));
  expect(await screen.findByTestId('pdf-viewer')).toBeTruthy();
  expect(calls()).toBe(1);
});

test('the spinner (and busy) stay until the thumb’s image has loaded, not just its signed URL', async () => {
  serve(async () => pdfPage(1));
  await show();
  await screen.findByTestId('pdf-thumb-d1');
  expect(screen.getByLabelText(t.common.loading)).toBeTruthy();
  expect(screen.getByTestId('pdf-d1').props.accessibilityState).toMatchObject({ busy: true });
  await load({ width: 1131, height: 1600 });
  expect(screen.queryByLabelText(t.common.loading)).toBeNull();
  expect(screen.getByTestId('pdf-d1').props.accessibilityState).toMatchObject({ busy: false });
});

test('a landscape page fills the card’s width from its top, in its own shape (never cut at the sides)', async () => {
  serve(async () => pdfPage(1));
  await show();
  await screen.findByTestId('pdf-thumb-d1');
  await load({ width: 1600, height: 1131 });
  expect(StyleSheet.flatten(thumb().props.style)).toMatchObject({
    position: 'absolute',
    top: 0,
    width: 240,
    height: 170,
  });
});

test('a 5xx or no network keeps the card with «تعذّر تحميل الصفحة»; a tap asks again', async () => {
  serve(async () => {
    throw new ApiError(502, { code: 'meta_error' });
  });
  await show();
  expect(await screen.findByText(t.inbox.pdf.pageFailed)).toBeTruthy();
  expect(
    screen.queryByRole('button', {
      name: t.inbox.viewMedia.replace('{kind}', t.inbox.media.document),
    }),
  ).toBeNull();
  serve(async () => pdfPage(1));
  await fireEvent.press(screen.getByTestId('pdf-d1'));
  expect(await screen.findByTestId('pdf-thumb-d1')).toBeTruthy();
  expect(calls()).toBe(2);
  // That tap only asked again: the viewer never opens by itself when the page comes back.
  expect(screen.queryByTestId('pdf-viewer')).toBeNull();
});
