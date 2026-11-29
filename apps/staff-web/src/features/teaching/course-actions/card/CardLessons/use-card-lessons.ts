import type { CourseCardLesson } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import type { CardLessonsProps } from './CardLessons.types';

/** The card keeps the next few; the rest wait in the «all» drawer. */
const SHOWN = 3;

export function useCardLessons({ lessons }: CardLessonsProps) {
  const [open, setOpen] = useState<CourseCardLesson | null>(null);
  const [all, setAll] = useState(false);
  return {
    lessons,
    none: lessons.length === 0,
    heading: `${t.courseCard.upcoming} · ${lessons.length}`,
    shown: lessons.slice(0, SHOWN),
    more: lessons.length > SHOWN,
    allLabel: t.courseCard.allUpcoming.replace('{n}', String(lessons.length)),
    open,
    openLesson: (lesson: CourseCardLesson) => {
      setAll(false);
      setOpen(lesson);
    },
    closeLesson: () => setOpen(null),
    all,
    showAll: () => setAll(true),
    hideAll: () => setAll(false),
  };
}
