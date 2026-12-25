import { Checkbox } from '@ab/web-kit';
import type { TagPicksProps } from './TagPicks.types';

/** One list of tags to tick (any of them, or none of them). */
export function TagPicks({ legend, tags, picked, onToggle }: TagPicksProps) {
  return (
    <fieldset className="grid gap-1">
      <legend className="text-sm font-semibold">{legend}</legend>
      {tags.map((tag) => (
        <Checkbox
          key={tag.id}
          label={tag.name}
          checked={picked.includes(tag.id)}
          onCheckedChange={() => onToggle(tag.id)}
        />
      ))}
    </fieldset>
  );
}
