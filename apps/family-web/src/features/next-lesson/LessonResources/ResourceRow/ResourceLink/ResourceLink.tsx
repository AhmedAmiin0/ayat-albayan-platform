import { Link } from '@tanstack/react-router';
import { Icon, t } from '@ab/web-kit';
import { ResourceWords } from '@/features/next-lesson/LessonResources/ResourceRow/ResourceWords';
import type { Props } from './ResourceLink.types';
import { ICON, ROW } from './resource-link.helpers';

/** A file or a link leaves for a new tab, with no way back into the portal (no opener). */
export function ResourceLink({ item, url }: Props) {
  return (
    <Link
      to={url}
      target="_blank"
      rel="noopener noreferrer"
      className={ROW}
      aria-label={t.portal.lessonScreen.resourceOpen.replace('{title}', item.title)}
    >
      <Icon name={ICON[item.kind]} className="text-lapis" />
      <ResourceWords item={item} />
      <Icon name="external" className="text-ink-3" />
    </Link>
  );
}
