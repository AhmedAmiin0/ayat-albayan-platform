import { t } from '@ab/mobile-kit';
import { pageUrl, pdfPage } from '@/inbox/messages/photo/photo-test-kit';
import { pdfCard, stripNote } from '@/inbox/messages/photo/PdfPreview/pdf-card';

const base = { doc: null, error: null, fetching: false, noThumb: false, loaded: null };
const doc = pdfPage(1);

test('a page still loading waits with no line', () => {
  expect(pdfCard({ ...base, fetching: true })).toEqual({
    failed: false,
    uri: null,
    waiting: true,
    note: null,
  });
});

test('page 1 waits until its own image has loaded', () => {
  expect(pdfCard({ ...base, doc })).toMatchObject({ uri: pageUrl(1), waiting: true, note: null });
  expect(pdfCard({ ...base, doc, loaded: pageUrl(1) })).toMatchObject({ waiting: false });
});

test('a thumb that failed after its re-sign shows no image and an empty line', () => {
  expect(pdfCard({ ...base, doc, noThumb: true })).toEqual({
    failed: false,
    uri: null,
    waiting: false,
    note: '',
  });
});

test('a failed page load says so, but not while it is fetching again', () => {
  const error = new Error('down');
  expect(pdfCard({ ...base, error })).toEqual({
    failed: true,
    uri: null,
    waiting: false,
    note: t.inbox.pdf.pageFailed,
  });
  expect(pdfCard({ ...base, error, fetching: true })).toMatchObject({
    failed: false,
    waiting: true,
  });
});

test('stripNote: busy hides the line, else the failure or an empty line', () => {
  expect(stripNote(true, true)).toBeNull();
  expect(stripNote(false, true)).toBe(t.inbox.pdf.pageFailed);
  expect(stripNote(false, false)).toBe('');
});
