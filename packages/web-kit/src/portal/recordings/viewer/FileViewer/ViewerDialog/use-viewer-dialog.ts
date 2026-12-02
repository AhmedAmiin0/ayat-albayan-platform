import { cn } from '@ab/web-kit/lib/utils';
import { useLessonFileUrl } from '@ab/web-kit/portal/recordings/use-recordings';
import { EXIT } from './viewer-dialog.helpers';
import type { Props } from './ViewerDialog.types';

export function useViewerDialog({ studentId, file, viewer }: Props) {
  const link = useLessonFileUrl({ studentId, fileId: file.id });
  return {
    link,
    className: cn('sm:max-w-[960px]', viewer.closing && EXIT),
    paged: viewer.page.total > 1,
  };
}
