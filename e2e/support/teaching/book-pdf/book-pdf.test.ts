import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { extractText } from 'unpdf';
import { bookPdf, bookVersion } from './book-pdf.ts';

const latin1 = (bytes: Uint8Array): string => Buffer.from(bytes).toString('latin1');

test('bookPdf is a PDF a real reader opens, one text line per page', async () => {
  const pdf = bookPdf({ pages: 3, label: 'e2e book' });
  assert.equal(latin1(pdf.subarray(0, 5)), '%PDF-');
  const { totalPages, text } = await extractText(new Uint8Array(pdf));
  assert.equal(totalPages, 3);
  assert.deepEqual(
    text.map((t) => t.trim()),
    ['e2e book page 1', 'e2e book page 2', 'e2e book page 3'],
  );
});

test('every xref offset points at its object, and startxref at the table', () => {
  const body = latin1(bookPdf({ pages: 2, label: 'x' }));
  const start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(body)?.[1]);
  assert.equal(body.slice(start, start + 4), 'xref');
  const offsets = [...body.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  assert.equal(offsets.length, 2 + 2 * 2 + 1);
  offsets.forEach((at, i) => assert.ok(body.startsWith(`${i + 1} 0 obj`, at), `object ${i + 1}`));
});

test('the same input gives the same bytes; another label another file', () => {
  const a = bookPdf({ pages: 3, label: 'one' });
  assert.deepEqual(bookPdf({ pages: 3, label: 'one' }), a);
  assert.notDeepEqual(bookPdf({ pages: 3, label: 'two' }), a);
});

test('bookVersion is the sha256 hex the upload sends as the version', () => {
  const pdf = bookPdf({ pages: 1, label: 'v' });
  assert.equal(bookVersion(pdf), createHash('sha256').update(pdf).digest('hex'));
  assert.match(bookVersion(pdf), /^[0-9a-f]{64}$/);
});

test('a label a PDF string cannot hold is refused, as are 0 pages', () => {
  assert.throws(() => bookPdf({ pages: 1, label: 'a(b' }), /label/);
  assert.throws(() => bookPdf({ pages: 1, label: 'نور' }), /label/);
  assert.throws(() => bookPdf({ pages: 0, label: 'x' }), /pages/);
});
