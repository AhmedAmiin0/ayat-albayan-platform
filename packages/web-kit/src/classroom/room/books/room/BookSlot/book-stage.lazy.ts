import { lazy } from 'react';

// The book page and its tools load only when a book is shared, like the mushaf page (docs/73:
// the main bundle grows by 5 KB gzip at most).
export const LazyBookStage = lazy(async () => {
  const { BookStage } = await import('@ab/web-kit/classroom/room/books/stage/BookStage');
  return { default: BookStage };
});
