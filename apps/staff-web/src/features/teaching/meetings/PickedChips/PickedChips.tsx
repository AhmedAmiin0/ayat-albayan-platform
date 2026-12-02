import { IconButton, Icon, t } from '@ab/web-kit';
import type { PickedChipsProps } from './PickedChips.types';
import { toggleStudent } from '@/features/teaching/meetings/instant/instant-form';

/** The picked students as chips, each with its own remove button. */
export function PickedChips({ picked, onPicked }: PickedChipsProps) {
  if (picked.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {picked.map((s) => (
        <li
          key={s.id}
          className="flex items-center gap-1 rounded-full border border-rule bg-sunk ps-3 text-sm"
        >
          <span>{s.name}</span>
          <IconButton
            label={t.meetings.remove.replace('{name}', s.name)}
            onClick={() => onPicked(toggleStudent(picked, s))}
          >
            <Icon name="x" />
          </IconButton>
        </li>
      ))}
    </ul>
  );
}
