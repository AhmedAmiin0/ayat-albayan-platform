import { describe, expect, it } from 'vitest';
import {
  bookPageArgs,
  bookPagesOf,
  isBookOp,
  jpegSize,
  parseBookOp,
} from '@/modules/messaging/inbox/files/pdf/book';
import { jpegOf } from './jpeg.test-util';

const op = (url: string) => parseBookOp(new URL(url, 'http://pdf'));

describe('bookPageArgs: one page, 80 % JPEG, scaled to the width, the height following', () => {
  it('names the page twice, one file, the flags of docs/74', () => {
    expect(bookPageArgs({ pdf: '/t/in.pdf', out: '/t/page', page: 14, width: 1280 })).toEqual([
      '-jpeg',
      '-jpegopt',
      'quality=80',
      '-scale-to-x',
      '1280',
      '-scale-to-y',
      '-1',
      '-f',
      '14',
      '-l',
      '14',
      '-singlefile',
      '/t/in.pdf',
      '/t/page',
    ]);
  });
});

describe('bookPagesOf: the page count, 0 for a locked file', () => {
  it('reads the last Pages line', () => {
    expect(bookPagesOf('Title: x\nEncrypted:      no\nPages:          3\n')).toBe(3);
  });

  it('an encrypted file never renders, whatever its count', () => {
    expect(bookPagesOf('Encrypted:      yes (print:no)\nPages:          3\n')).toBe(0);
  });

  it("the file's own Title cannot unlock it: the last Encrypted line wins", () => {
    expect(bookPagesOf('Title: a\nEncrypted: no\nEncrypted:      yes\nPages: 3\n')).toBe(0);
  });

  it('no Pages line is 0', () => {
    expect(bookPagesOf('Syntax Error\n')).toBe(0);
  });
});

describe('parseBookOp: /book-info and /book-page?page=n only', () => {
  it.each([
    ['/book-info', { op: 'book-info' }],
    ['/book-page?page=1', { op: 'book-page', page: 1 }],
    ['/book-page?page=2000', { op: 'book-page', page: 2000 }],
    ['/book-info?page=1', null],
    ['/book-page', null],
    ['/book-page?page=0', null],
    ['/book-page?page=2001', null],
    ['/book-page?page=1.5', null],
    ['/book-page?page=1&width=99', null],
    ['/book-run', null],
  ])('%s → %o', (url, expected) => {
    expect(op(url)).toEqual(expected);
  });

  it('tells a book op from the chat preview ops', () => {
    expect([isBookOp({ op: 'book-info' }), isBookOp({ op: 'pages' })]).toEqual([true, false]);
  });
});

describe('jpegSize: the frame header of a JPEG', () => {
  it('reads width and height past the other segments', () => {
    expect(jpegSize(jpegOf({ w: 1280, h: 1811 }))).toEqual({ w: 1280, h: 1811 });
  });

  it('anything else is null', () => {
    expect(jpegSize(new TextEncoder().encode('%PDF-1.4'))).toBeNull();
    expect(jpegSize(new Uint8Array([0xff, 0xd8, 0xff]))).toBeNull();
  });
});

describe('parseBookOp: a book kept on disk, its pages asked by version', () => {
  const V = 'a'.repeat(64);
  const parse = (path: string) => parseBookOp(new URL(`http://pdf${path}`));
  it.each([
    [`/book-open?v=${V}`, { op: 'book-open', version: V }],
    [`/book-at?page=3&v=${V}`, { op: 'book-at', version: V, page: 3 }],
    [`/book-at?v=${V}&page=3`, { op: 'book-at', version: V, page: 3 }],
    ['/book-open?v=ABC', null],
    [`/book-open?v=${V}&page=1`, null],
    [`/book-at?page=0&v=${V}`, null],
    ['/book-at?page=1&v=../x', null],
    [`/book-at?v=${V}`, null],
  ])('%s', (path, op) => {
    expect(parse(path)).toEqual(op);
  });
});
