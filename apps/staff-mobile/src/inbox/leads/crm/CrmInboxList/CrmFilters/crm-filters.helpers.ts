import type { CrmInboxTeam } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { FilterChip } from '@/core/ui/filters';
import { CHANNEL_PILLS } from '@/inbox/leads/crm/crm-words';
import type { CrmFiltersProps } from './CrmFilters.types';

/** Today's list has no channel filter: the channel counts only on the gated tabs. */
export const hasChannels = (p: Pick<CrmFiltersProps, 'tab'>): boolean => p.tab !== 'today';

const channelChips = (p: CrmFiltersProps): FilterChip[] =>
  hasChannels(p) && p.channel !== 'all'
    ? [
        {
          key: 'channel',
          label: CHANNEL_PILLS.find((pill) => pill.value === p.channel)?.label ?? p.channel,
          onClear: () => p.onChannel('all'),
        },
      ]
    : [];

/** The person by name once the team is read; the filter's own name until then. */
const personChips = (p: CrmFiltersProps, team: CrmInboxTeam | undefined): FilterChip[] =>
  p.assignee === undefined
    ? []
    : [
        {
          key: 'person',
          label:
            team?.people.find((who) => who.id === p.assignee)?.name ??
            t.crm.inbox.screen.personFilter,
          onClear: () => p.onPerson(undefined),
        },
      ];

/** The filters off their default, in the sheet's order: the channel, then the person. */
export const activeChips = (p: CrmFiltersProps, team: CrmInboxTeam | undefined): FilterChip[] => [
  ...channelChips(p),
  ...personChips(p, team),
];
