import { View } from 'react-native';
import { FilterPills, space, t } from '@ab/mobile-kit';
import { CHANNEL_PILLS } from '@/inbox/leads/crm/crm-words';
import { PreviewBanner } from '@/inbox/leads/crm/PreviewBanner';
import { CrmListMenu } from '@/inbox/leads/crm/CrmInboxList/CrmListMenu';
import { TeamNow } from '@/inbox/leads/crm/CrmInboxList/TeamNow';
import type { CrmFiltersProps } from './CrmFilters.types';

/** Under the header: the preview banner, the team strip, the tabs and the channel chips. */
export function CrmFilters(p: CrmFiltersProps) {
  return (
    <View testID="crm-filters" style={{ gap: space[2] }}>
      <PreviewBanner as={p.preview} />
      {p.teamStrip ? (
        <TeamNow
          assignee={p.assignee}
          unassigned={p.tab === 'unassigned'}
          onPerson={p.onPerson}
          onUnassigned={() => p.onTab('unassigned')}
        />
      ) : null}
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
        <CrmListMenu />
      </View>
      {p.tab === 'today' ? null : (
        <FilterPills
          items={CHANNEL_PILLS}
          value={p.channel}
          onChange={p.onChannel}
          accessibilityLabel={t.crm.inbox.screen.channels}
        />
      )}
    </View>
  );
}
