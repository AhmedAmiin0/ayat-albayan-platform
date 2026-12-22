import { FilterPills, t } from '@ab/mobile-kit';
import type { ViewChipsProps } from './ViewChips.types';
import { useViewChips } from './use-view-chips';

/** The four built-in views with their counts, then the viewer's saved views. */
export function ViewChips(props: ViewChipsProps) {
  const chips = useViewChips(props);
  return (
    <FilterPills
      items={chips.items}
      value={props.value}
      onChange={chips.pick}
      accessibilityLabel={t.crm.contacts.phone.list.views}
    />
  );
}
