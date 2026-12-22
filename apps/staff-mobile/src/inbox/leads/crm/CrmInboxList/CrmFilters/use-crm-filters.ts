import { crmInboxTeamQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { crmCalls } from '@/inbox/leads/crm/crm-api';
import type { CrmFiltersProps } from './CrmFilters.types';
import { activeChips, hasChannels } from './crm-filters.helpers';
import { useListSettings } from './use-list-settings';

/** The sheet's open state, what it holds, and the chips of the filters that are on. */
export function useCrmFilters(p: CrmFiltersProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const settings = useListSettings(close);
  const team = useQuery({ ...crmInboxTeamQuery(crmCalls), enabled: p.teamStrip }).data;
  const chips = activeChips(p, team);
  const channels = hasChannels(p);
  return {
    open,
    show: () => setOpen(true),
    close,
    settings,
    channels,
    chips,
    shown: channels || p.teamStrip || settings.shown,
  };
}
