import { pdfMetaLine, type MessageView } from '@ab/shared';
import { act, screen } from '@testing-library/react-native';
import type { ViewToken } from 'react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { SeenRowsContext, seenRows } from '@/inbox/messages/hooks/seen-rows';
import { MessageFile } from '@/inbox/messages/components/MessageFile';
import { MessageBubble } from '@/inbox/messages/components/MessageBubble';
import { PHONE } from '@/inbox/shared/thread-fixtures';
import { pdfDoc, pdfPage, pdfPath } from '@/inbox/messages/photo/photo-test-kit';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

// A PDF as WhatsApp: page 1 once the row is on screen (never a
// burst for a long thread), and a name that is never «File / File».
interface Row {
  id: string;
}
const calls = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .filter(([p]) => p === pdfPath(1)).length;
const token = (id: string): ViewToken<Row> => ({
  item: { id },
  key: id,
  index: 0,
  isViewable: true,
});
const days = jest.fn();

/** The thread list's side: its seen rows, fed by the viewability reports a test makes. */
function listed(row: MessageView) {
  const seen = seenRows<Row>(days);
  const report = (ids: string[]) => seen.onViewableItemsChanged({ viewableItems: ids.map(token) });
  const ui = (m: MessageView) => (
    <SeenRowsContext value={seen.rows}>
      <MessageFile message={m} phone={PHONE} />
    </SeenRowsContext>
  );
  return { report, ui, first: ui(row) };
}

beforeEach(() => {
  days.mockReset();
  mockApi.reset('read');
  mockApi.onRead(async () => pdfPage(1));
});

test('a family’s PDF asks page 1 once its row is on screen, and once: a scroll away keeps it', async () => {
  const list = listed(pdfDoc());
  const shown = await renderWithQuery(list.first);
  expect(calls()).toBe(0);
  expect(screen.queryByTestId('pdf-thumb-d1')).toBeNull();
  await act(async () => list.report(['other']));
  expect(calls()).toBe(0);
  await act(async () => list.report(['d1']));
  expect(await screen.findByTestId('pdf-thumb-d1')).toBeTruthy();
  await act(async () => list.report([]));
  await shown.rerender(list.ui(pdfDoc({ body: 'x' })));
  expect(screen.getByTestId('pdf-thumb-d1')).toBeTruthy();
  expect(calls()).toBe(1);
  // The floating day still hears every report.
  expect(days).toHaveBeenCalledTimes(3);
});

test.each([
  ['its file name', { media_name: 'خطة الحفظ.pdf', body: 'plan.pdf' }, 'خطة الحفظ.pdf'],
  [
    'no file name: a caption line that reads as one',
    { media_name: null, body: 'plan.pdf\nmore' },
    'plan.pdf',
  ],
  [
    'no file name, no such caption: «ملف PDF»',
    { media_name: null, body: 'please read' },
    t.inbox.pdf.untitled,
  ],
])('the name: %s', async (_, fields, name) => {
  let answer: (page: unknown) => void = () => undefined;
  mockApi.onRead(() => new Promise((r) => (answer = r)));
  await renderWithQuery(<MessageFile message={pdfDoc(fields)} phone={PHONE} />);
  expect(screen.getAllByText(name)).toHaveLength(1);
  // The meta line never says a generic file before page 1 answers.
  expect(screen.queryByText(t.inbox.media.document)).toBeNull();
  expect(screen.getAllByText(t.inbox.pdf.type)).toHaveLength(2);
  await act(async () => answer(pdfPage(1)));
  expect(await screen.findByText(pdfMetaLine(pdfPage(1), t.inbox.pdf))).toBeTruthy();
});

test('a caption that is only the name shows once, on the card (never the name twice)', async () => {
  await renderWithQuery(
    <MessageBubble message={pdfDoc({ media_name: null, body: 'plan.pdf' })} phone={PHONE} />,
  );
  expect(await screen.findByTestId('pdf-thumb-d1')).toBeTruthy();
  expect(screen.getAllByText('plan.pdf')).toHaveLength(1);
});
