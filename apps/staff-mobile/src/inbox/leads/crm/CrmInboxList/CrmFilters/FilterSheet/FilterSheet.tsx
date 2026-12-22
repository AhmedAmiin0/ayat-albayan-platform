import { View } from 'react-native';
import { Button, FilterPills, Sheet, space, t } from '@ab/mobile-kit';
import { CHANNEL_PILLS } from '@/inbox/leads/crm/crm-words';
import { TeamNow } from '@/inbox/leads/crm/CrmInboxList/TeamNow';
import type { FilterSheetProps } from './FilterSheet.types';
import { ListSettings } from './ListSettings';

/** Every filter and list setting in one sheet; a pick applies at once, the sheet stays open. */
export function FilterSheet({ open, onClose, view }: FilterSheetProps) {
  const p = view.filters;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="crm-filter-sheet"
      label={t.crm.inbox.screen.filterTitle}
      title={t.crm.inbox.screen.filterTitle}
      scroll
    >
      <View style={{ gap: space[4] }}>
        {view.channels ? (
          <FilterPills
            items={CHANNEL_PILLS}
            value={p.channel}
            onChange={p.onChannel}
            accessibilityLabel={t.crm.inbox.screen.channels}
            wrap
          />
        ) : null}
        {p.teamStrip ? (
          <TeamNow
            assignee={p.assignee}
            unassigned={p.tab === 'unassigned'}
            onPerson={p.onPerson}
            onUnassigned={() => p.onTab('unassigned')}
          />
        ) : null}
        <ListSettings settings={view.settings} />
        <Button label={t.mobile.filters.clear} variant="secondary" onPress={p.onReset} />
      </View>
    </Sheet>
  );
}
