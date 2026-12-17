import { t } from '@ab/web-kit';
import type { Props } from './ResourceWords.types';

/** The teacher's title as given (either direction), its kind underneath. */
export function ResourceWords({ item }: Props) {
  return (
    <span className="grid min-w-0 flex-1">
      <span dir="auto" className="truncate text-sm text-ink">
        {item.title}
      </span>
      <span className="text-xs text-ink-3">{t.portal.lessonScreen.resourceKinds[item.kind]}</span>
    </span>
  );
}
