import { cn } from '@ab/web-kit/lib/utils';
import { GROUP } from './media-groups.helpers';
import type { MediaGroupsProps } from './MediaGroups.types';
import { MediaItem } from './MediaItem';
import { useMediaGroups } from './use-media-groups';

/** A tab's loaded groups under their headings: photos in a grid, the rest one per row. */
export function MediaGroups(p: MediaGroupsProps) {
  const headed = useMediaGroups(p);
  return (
    <div className="grid gap-5">
      {headed.map(({ group, heading }) => (
        <section key={group.key} aria-label={heading} className={GROUP}>
          <h3 className="text-xs font-bold text-ink-3">{heading}</h3>
          <ul className={cn('grid gap-1', p.tab === 'photos' && 'grid-cols-3 gap-1.5')}>
            {group.items.map((item) => (
              <li key={item.id}>
                <MediaItem item={item} onStale={p.onStale} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
