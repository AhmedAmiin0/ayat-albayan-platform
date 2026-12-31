import { describe, expect, it } from 'vitest';
import { aRoomBook } from '../../testing/lesson-book.builder';
import { ownPendingOf, uploadLineState } from '..';

const pending = {
  id: 'b0000000-0000-4000-8000-0000000000ff',
  title: 'كتابي',
  status: 'processing' as const,
  failure: null,
};

describe("the upload line beside the sheet's own-upload rows", () => {
  it('leaves «being prepared» to the row once the list names the own uploads', () => {
    expect(uploadLineState('processing', { books: [], own_pending: [pending] })).toBe('idle');
    expect(uploadLineState('processing', { books: [aRoomBook()], own_pending: [] })).toBe('idle');
  });

  it('keeps saying it with an older API, or before the list is read', () => {
    expect(uploadLineState('processing', { books: [] })).toBe('processing');
    expect(uploadLineState('processing', undefined)).toBe('processing');
  });

  it('a library file: its row speaks in a meeting, and the line stays where no list names it', () => {
    const meeting = { books: [], own_pending: [], uploads_to_library: true };
    expect(uploadLineState('library', meeting)).toBe('idle');
    expect(uploadLineState('library', { books: [], own_pending: [] })).toBe('library');
    expect(uploadLineState('library', undefined)).toBe('library');
  });

  it('every other state is its own', () => {
    for (const state of ['idle', 'hashing', 'busy', 'not_pdf', 'too_large', 'failed'] as const) {
      expect(uploadLineState(state, { books: [], own_pending: [] })).toBe(state);
    }
  });
});

describe('ownPendingOf', () => {
  it('lists the own uploads, and none from an older API or before the read', () => {
    expect(ownPendingOf({ books: [], own_pending: [pending] })).toEqual([pending]);
    expect(ownPendingOf({ books: [] })).toEqual([]);
    expect(ownPendingOf(undefined)).toEqual([]);
  });
});
