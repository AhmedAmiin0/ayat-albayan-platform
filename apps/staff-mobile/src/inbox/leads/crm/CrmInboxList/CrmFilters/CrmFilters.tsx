import { View } from 'react-native';
import { FilterPills, space, t } from '@ab/mobile-kit';
import { FilterButton, FilterChips } from '@/core/ui/filters';
import { PreviewBanner } from '@/inbox/leads/crm/PreviewBanner';
import type { CrmFiltersProps } from './CrmFilters.types';
import { FilterSheet } from './FilterSheet';
import { useCrmFilters } from './use-crm-filters';

/**
 * Under the header: the tabs and one filter button, then a chip per active filter. Channels, the
 * team strip and the list settings wait in the sheet so the rows get the screen; the block never
 * grows into the list's share of the column.
 */
export function CrmFilters(p: CrmFiltersProps) {
  const f = useCrmFilters(p);
  return (
    <View testID="crm-filters" style={{ gap: space[2], flexGrow: 0, flexShrink: 0 }}>
      <PreviewBanner as={p.preview} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
        <View style={{ flex: 1 }}>
          <FilterPills
            items={p.tabs}
            value={p.tab}
            onChange={p.onTab}
            accessibilityLabel={t.crm.inbox.screen.listLabel}
            fit
          />
        </View>
        {f.shown ? (
          <FilterButton count={f.chips.length} onPress={f.show} testID="crm-filter-button" />
        ) : null}
      </View>
      <FilterChips chips={f.chips} />
      <FilterSheet
        open={f.open}
        onClose={f.close}
        view={{ filters: p, channels: f.channels, settings: f.settings }}
      />
    </View>
  );
}
