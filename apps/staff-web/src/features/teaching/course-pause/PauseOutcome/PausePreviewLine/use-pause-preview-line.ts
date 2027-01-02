import { coursePauseErrorCode, coursePausePreviewText } from '@ab/client-core';
import type { CoursePausePreview } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t, useViewerTz } from '@ab/web-kit';
import { coursePausePreviewQuery } from '@/features/teaching/course-pause/api';
import { useSharedCourse } from '@/lib/course-shared';
import { pauseLines } from '@/features/teaching/course-pause/pause-form';
import type { PausePreviewLineProps } from './PausePreviewLine.types';

/** The answer's lines: the dates and the extension, else its one count line. */
const linesOf = (data: CoursePausePreview, tz: string): string[] =>
  data.starts
    ? pauseLines(data, tz)
    : [coursePausePreviewText(t.coursePause.preview, data.lessons)];

/** Why the confirm is blocked although nobody is named; null for any other failure. */
const blockText = (error: unknown): string | null =>
  coursePauseErrorCode(error) === 'course_unattributed'
    ? t.coursePause.errors.course_unattributed
    : null;

/** Re-read as the dates change, valid dates only. */
export function usePausePreviewLine({ studentId, from, until }: PausePreviewLineProps) {
  const tz = useViewerTz();
  const preview = useQuery(coursePausePreviewQuery({ studentId, from, until }));
  const shared = useSharedCourse();
  return {
    refusal: shared.textOf(preview.error) ?? blockText(preview.error),
    failed: preview.isError,
    fetching: preview.isFetching,
    lines: preview.data ? linesOf(preview.data, tz) : [t.coursePause.previewLoading],
  };
}
