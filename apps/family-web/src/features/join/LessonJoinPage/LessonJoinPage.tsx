import { Card, EmptyState, QueryState, t } from '@ab/web-kit';
import { GoHome } from '@/features/recordings';
import { JoinNow } from './JoinNow';
import type { Props } from './LessonJoinPage.types';
import { useLessonJoinPage } from './use-lesson-join-page';

/** The join link's landing (docs/71 Part 3): the way in is a tap, never opened by itself. */
export function LessonJoinPage({ lessonId }: Props) {
  const { read, titleId, missing } = useLessonJoinPage({ lessonId });
  if (missing) return <EmptyState title={t.common.notFound} action={<GoHome />} />;
  return (
    <section aria-labelledby={titleId} className="grid animate-fade-up gap-4">
      <h1 id={titleId} className="font-display text-h2 font-bold">
        {t.portal.joinLink.title}
      </h1>
      <Card className="grid gap-4 p-4 sm:p-5">
        <QueryState query={read} rows={1}>
          {(target) => <JoinNow target={target} />}
        </QueryState>
      </Card>
    </section>
  );
}
