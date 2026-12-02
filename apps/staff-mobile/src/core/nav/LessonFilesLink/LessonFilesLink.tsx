import { Button, t } from '@ab/mobile-kit';
import type { LessonFilesLinkProps } from './LessonFilesLink.types';
import { useLessonFilesLink } from './use-lesson-files-link';

/** In core/nav (a leaf) so the student file and teacher report don't import all of teaching. */
export function LessonFilesLink(props: LessonFilesLinkProps) {
  const open = useLessonFilesLink(props);
  return <Button variant="secondary" label={t.lessonFiles.title} onPress={open} />;
}
