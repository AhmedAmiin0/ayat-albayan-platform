import { Card } from '@ab/web-kit/components/ui/surface/Card';
import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { LessonBookPagesProps } from './LessonBookPages.types';
import { MarkedPage } from './MarkedPage';
import { useLessonBookPages } from './use-lesson-book-pages';

/**
 * The lesson's pages view any time after it (docs/78 Part 1 «Later view», artboard 5): each page
 * the teacher marked, its rings and bands where she drew them, and what she marked as one line.
 */
export function LessonBookPages(props: LessonBookPagesProps) {
  const v = useLessonBookPages(props);
  if (v.hidden) return null;
  return (
    <Card asChild className="grid content-start gap-4 p-5">
      <section aria-labelledby={v.headingId}>
        <div className="grid gap-1">
          <h2 id={v.headingId} className="font-display text-h3 font-bold">
            {t.bookPages.tab}
          </h2>
          <p className="text-sm text-ink-3">{t.bookPages.legend}</p>
        </div>
        <QueryState
          query={v.query}
          loading={
            <p role="status" className="text-sm text-ink-3">
              {t.bookPages.loading}
            </p>
          }
          error={
            <div className="grid justify-items-start gap-2">
              <FormAlert>{t.bookPages.failed}</FormAlert>
              <Button type="button" variant="secondary" className="min-h-11" onClick={v.retry}>
                {t.bookPages.retry}
              </Button>
            </div>
          }
        >
          {(data) => (
            <ul className="grid gap-6">
              {data.pages.map((page) => (
                <MarkedPage key={`${page.book_id}|${page.page}`} page={page} />
              ))}
            </ul>
          )}
        </QueryState>
      </section>
    </Card>
  );
}
