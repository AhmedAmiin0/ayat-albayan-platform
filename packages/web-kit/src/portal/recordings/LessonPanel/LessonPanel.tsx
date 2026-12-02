import { Card } from '@ab/web-kit/components/ui/surface/card';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import { Body } from './Body';
import type { Props } from './LessonPanel.types';
import { useLessonPanel } from './use-lesson-panel';

/** A new pick mounts a new panel, which fades up in place. */
export function LessonPanel({ student, lessonId, onOpenReport }: Props) {
  const { query } = useLessonPanel({ student, lessonId });
  return (
    <Card asChild className="@container animate-fade-up p-5">
      <section aria-label={t.lessonFiles.lessonPage}>
        <QueryState query={query} rows={2}>
          {(view) => <Body view={view} student={student} onOpenReport={onOpenReport} />}
        </QueryState>
      </section>
    </Card>
  );
}
