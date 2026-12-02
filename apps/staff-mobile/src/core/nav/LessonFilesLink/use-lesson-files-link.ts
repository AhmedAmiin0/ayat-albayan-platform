import { router, usePathname } from 'expo-router';
import type { LessonFilesLinkProps } from './LessonFilesLink.types';
import { lessonFilesHref } from './lesson-files-href';

export function useLessonFilesLink({ lessonId, admin }: LessonFilesLinkProps): () => void {
  const at = usePathname();
  return () => router.push(lessonFilesHref({ lessonId, admin, at }));
}
