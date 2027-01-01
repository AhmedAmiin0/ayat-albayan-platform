import type { TimedItem } from '@ab/schedule';
import { Drawer } from '@ab/web-kit/components/ui/overlay/Drawer';
import {
  blockLabel,
  dayTitle,
  groupTitle,
  joinParts,
} from '@ab/web-kit/schedule/calendar/calendar-text';
import { EntryButton } from '@ab/web-kit/schedule/calendar/EntryButton';
import type { GroupListProps } from './GroupList.types';

/** A group's lessons in the drawer; each opens its lesson. */
export function GroupList<L extends TimedItem>({
  group,
  entry,
  onPick,
  onClose,
}: GroupListProps<L>) {
  const title = joinParts([dayTitle(group.date), groupTitle(group.block.span)]);
  return (
    <Drawer title={title} onClose={onClose}>
      <ul className="grid gap-2 px-5 py-4">
        {group.block.items.map((item) => (
          <li key={item.id}>
            <EntryButton
              shape="row"
              entry={entry(item)}
              label={blockLabel(entry(item), group.date)}
              onPress={() => onPick(item)}
            />
          </li>
        ))}
      </ul>
    </Drawer>
  );
}
