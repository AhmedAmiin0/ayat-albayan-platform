import { t } from '@ab/web-kit';
import type { FilterPicksProps } from './FilterPicks.types';
import { TagPicks } from './TagPicks';

/** By tags: any of these, and none of those. */
export function FilterPicks({ tags, anyOf, noneOf, onToggle }: FilterPicksProps) {
  const W = t.crm.campaigns.audience;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TagPicks
        legend={W.tagsAny}
        tags={tags}
        picked={anyOf}
        onToggle={(id) => onToggle('tags_any', id)}
      />
      <TagPicks
        legend={W.tagsNone}
        tags={tags}
        picked={noneOf}
        onToggle={(id) => onToggle('tags_none', id)}
      />
    </div>
  );
}
