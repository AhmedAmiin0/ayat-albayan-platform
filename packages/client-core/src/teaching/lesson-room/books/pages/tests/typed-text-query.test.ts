import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../../core/http/testing/answering-call';
import { BOOK_ID, VERSION } from '../../testing/book-state.builder';
import { aTypedText, LESSON_ROOM } from '../../testing/lesson-book.builder';
import { typedTextQuery } from '..';

const at = { target: LESSON_ROOM, token: 'room-token', bookId: BOOK_ID, version: VERSION };

describe('a typed book text in the room (docs/74 Phase 2)', () => {
  it('keys the text by book and version only, and keeps it: a version never changes', () => {
    const query = typedTextQuery(answeringCall({}).call, at);
    expect(query.queryKey).toEqual(['books', BOOK_ID, VERSION, 'text']);
    expect(query.staleTime).toBe(Number.POSITIVE_INFINITY);
    expect(JSON.stringify(query.queryKey)).not.toContain('room-token');
  });

  it('asks with the room token in the body and answers the book', async () => {
    const api = answeringCall(aTypedText());
    const text = await typedTextQuery(api.call, at).queryFn();
    expect(text.book.title).toBe('تحفة الأطفال');
  });

  it('refuses an answer of another version, so a page split never mixes two texts', async () => {
    const api = answeringCall({ ...aTypedText(), version: 'b'.repeat(64) });
    await expect(typedTextQuery(api.call, at).queryFn()).rejects.toThrow('book_text_version');
  });
});
