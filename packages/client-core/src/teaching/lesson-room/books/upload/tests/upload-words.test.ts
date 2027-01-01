import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import { describe, expect, it } from 'vitest';
import { ownUploadText, uploadLineText, type BookUploadState } from '..';

const upload = {
  busy: 'sending',
  processing: 'processing',
  library: 'in the library',
  too_large: 'over {mb}',
  not_pdf: 'not a pdf',
  not_teacher: 'no teacher profile',
  failed: 'failed',
  hashing: 'preparing {pct}%',
  preparing: 'being prepared',
  bookFailed: 'not prepared: {reason}',
  otherFailure: 'could not be prepared',
};
const failure = {
  locked: 'locked',
  tooManyPages: 'too many pages',
  mismatch: 'mismatch',
  missing: 'missing',
  unreadable: 'unreadable',
  notPdf: 'not pdf',
  tooLarge: 'too large',
};
const book = {
  id: 'b0000000-0000-4000-8000-0000000000ff',
  title: 'x',
  status: 'processing' as const,
  failure: null,
};

describe('the upload words both kits show', () => {
  it('the line says each state, with the hash share and the size limit filled in', () => {
    const states: BookUploadState[] = ['idle', 'hashing', 'busy', 'too_large', 'not_teacher'];
    const line = (state: BookUploadState) =>
      uploadLineText(state, { words: upload, maxMb: 15, progress: 0.426 });
    expect(states.map(line)).toEqual([
      '',
      'preparing 43%',
      'sending',
      'over 15',
      'no teacher profile',
    ]);
  });

  it('an own upload is being prepared, or says why it failed', () => {
    const words = { upload, failure };
    expect(ownUploadText(book, words)).toBe('being prepared');
    const failed = { ...book, status: 'failed' as const };
    expect(ownUploadText({ ...failed, failure: 'tooManyPages' }, words)).toBe(
      'not prepared: too many pages',
    );
    expect(ownUploadText({ ...failed, failure: 'other' }, words)).toBe(
      'not prepared: could not be prepared',
    );
    expect(ownUploadText({ ...failed, failure: null }, words)).toBe(
      'not prepared: could not be prepared',
    );
  });
});

describe('an admin’s added book: the next step, in words a phone user can follow', () => {
  it.each([
    ['ar', ar, /من الموقع/, /قائمة كتبه في الغرفة/],
    ['en', en, /on the website/, /that teacher's list in the room/],
  ] as const)('%s: names the website’s page and whose list it reaches', (...[, words, ...says]) => {
    const line = words.bookRoom.upload.library;
    expect(line).toContain(words.bookLibrary.nav);
    says.forEach((part) => expect(line).toMatch(part));
  });
});
