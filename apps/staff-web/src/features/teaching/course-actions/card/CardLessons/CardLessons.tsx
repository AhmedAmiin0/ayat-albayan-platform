import { Button, Drawer, t } from '@ab/web-kit';
import { CardLessonDrawer } from '@/features/teaching/course-actions/card/CardLessonDrawer';
import type { CardLessonsProps } from './CardLessons.types';
import { LessonRow } from './LessonRow';
import { useCardLessons } from './use-card-lessons';

/** The next lessons on the card; a row opens the lesson's drawer. */
export function CardLessons(props: CardLessonsProps) {
  const v = useCardLessons(props);
  return (
    <section aria-label={t.courseCard.upcoming} className="grid gap-2">
      <h3 className="text-xs font-semibold text-ink-3">{v.heading}</h3>
      {v.none && <p className="text-sm text-ink-3">{t.courseCard.noUpcoming}</p>}
      {!v.none && (
        <ul className="grid gap-1">
          {v.shown.map((l) => (
            <LessonRow key={l.id} lesson={l} onOpen={v.openLesson} />
          ))}
        </ul>
      )}
      {v.more && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={v.showAll}
          className="justify-self-start"
        >
          {v.allLabel}
        </Button>
      )}
      {v.all && (
        <Drawer title={t.courseCard.upcoming} onClose={v.hideAll}>
          <ul className="grid gap-1">
            {v.lessons.map((l) => (
              <LessonRow key={l.id} lesson={l} onOpen={v.openLesson} />
            ))}
          </ul>
        </Drawer>
      )}
      {v.open && (
        <CardLessonDrawer
          studentId={props.studentId}
          lesson={v.open}
          onClose={v.closeLesson}
          onDone={props.onDone}
        />
      )}
    </section>
  );
}
