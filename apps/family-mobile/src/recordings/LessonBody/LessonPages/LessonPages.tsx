import { BookPages, Section, t } from '@ab/mobile-kit';
import { LoadState } from '@/ui';
import type { LessonPagesProps } from './LessonPages.types';
import { useLessonPages } from './use-lesson-pages';

/** The Pages part: what the teacher marked on the book pages in the lesson (docs/78 Part 1). */
export function LessonPages(props: LessonPagesProps) {
  const { read, hidden } = useLessonPages(props);
  if (hidden) return null;
  return (
    <Section title={t.bookPages.tab}>
      <LoadState query={read}>{({ pages }) => <BookPages pages={pages} />}</LoadState>
    </Section>
  );
}
