import { lessonMinutes } from '@ab/client-core';
import type { PortalLesson, PortalStudent } from '@ab/shared';
import { firstName } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { teacherLabel } from '@ab/web-kit/lib/i18n/teacher-label';

export const A = t.portal.actions;

export const sublineOf = (lesson: PortalLesson, student: PortalStudent): string =>
  A.askSubline
    .replace('{student}', firstName(student.name))
    .replace('{teacher}', teacherLabel(lesson.teacher))
    .replace(
      '{minutes}',
      t.portal.app.lesson.minutes.replace('{n}', String(lessonMinutes(lesson))),
    );
