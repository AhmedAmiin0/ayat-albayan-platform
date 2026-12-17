import { t } from '@ab/web-kit';
import { ResourceWords } from '@/features/next-lesson/LessonResources/ResourceRow/ResourceWords';
import type { Props } from './MissingFile.types';

export function MissingFile({ item }: Props) {
  return (
    <div className="grid gap-1 px-2 py-1.5">
      <ResourceWords item={item} />
      <p className="text-xs text-ink-2">{t.portal.lessonScreen.resourceMissing}</p>
    </div>
  );
}
