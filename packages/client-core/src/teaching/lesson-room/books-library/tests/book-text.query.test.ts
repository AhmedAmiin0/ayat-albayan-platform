import { bookLibraryRoutes } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { BOOK_ID } from '../../books/testing/book-state.builder';
import { aTypedText } from '../../books/testing/lesson-book.builder';
import { bookTextQueryOptions } from '..';

describe('the library reads a typed book before it is on (docs/74 Phase 2)', () => {
  it("keys the read by the book under the text route's key and keeps it a while", async () => {
    const api = answeringCall(aTypedText());
    const query = bookTextQueryOptions(api.call, BOOK_ID);
    expect(query.queryKey).toEqual(bookLibraryRoutes.text.key.of({ id: BOOK_ID }));
    expect(query.staleTime).toBeGreaterThan(0);
    expect((await query.queryFn()).book.chapters).toHaveLength(1);
  });
});
