import { lazy } from 'react';

// The marked book pages load only where a lesson is opened: imported statically, the kit's index
// would put them in each app's first chunk (docs/73: the main bundle grows by 5 KB gzip at most).
export const LazyLessonBookPages = lazy(async () => {
  const { LessonBookPages } = await import('@ab/web-kit/portal/book-pages/LessonBookPages');
  return { default: LessonBookPages };
});
