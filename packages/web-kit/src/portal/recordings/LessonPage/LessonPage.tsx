import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import { Body } from './Body';
import type { Props } from './LessonPage.types';
import { useLessonPage } from './use-lesson-page';

/** Reached from an attended row even when nothing was recorded. */
export function LessonPage({ student, lessonId, onOpenReport, onBack }: Props) {
  const { query, loaded } = useLessonPage({ student, lessonId });
  return (
    <section
      aria-label={t.lessonFiles.lessonPage}
      className="@container grid grid-cols-1 animate-fade-up gap-4"
    >
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="justify-self-start"
        onClick={onBack}
      >
        <Icon name="chevron-right" />
        {t.common.back}
      </Button>
      {!loaded && <h1 className="font-display text-h2 font-bold">{t.lessonFiles.lessonPage}</h1>}
      <QueryState query={query} rows={3}>
        {(view) => <Body view={view} student={student} onOpenReport={onOpenReport} />}
      </QueryState>
    </section>
  );
}
