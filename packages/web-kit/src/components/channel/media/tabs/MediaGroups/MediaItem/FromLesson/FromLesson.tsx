import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { FromLessonProps } from './FromLesson.types';

/** «From the lesson materials» under an item the teacher added to a lesson; nothing otherwise. */
export function FromLesson({ source }: FromLessonProps) {
  if (source !== 'resource') return null;
  return <span className="text-2xs text-ink-3">{t.studentChannel.mediaTabs.resource}</span>;
}
