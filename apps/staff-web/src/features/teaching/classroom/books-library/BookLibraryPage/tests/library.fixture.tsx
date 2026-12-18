import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { LessonBook } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { BookLibraryPage } from '@/features/teaching/classroom/books-library';
import { TEACHERS } from './library-teachers';

export const libraryApi = mockCall();

/** The library page over the fake call(); GET /books answers `books`, or nothing answers it. */
export function showLibrary(books?: LessonBook[]) {
  if (books) libraryApi.answer('GET', '/books', { books });
  libraryApi.answer('GET', '/students/teacher-options', TEACHERS);
  const options = { queries: { retry: false }, mutations: { retry: false } };
  const client = new QueryClient({ defaultOptions: options });
  render(
    <QueryClientProvider client={client}>
      <BookLibraryPage />
    </QueryClientProvider>,
  );
  return client;
}
