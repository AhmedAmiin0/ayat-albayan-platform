import type { ChannelChoice, CrmListTab } from '@ab/client-core';
import type { CrmInboxPreviewRole } from '@ab/shared';
import type { FilterPill } from '@ab/mobile-kit';
import type { useListSettings } from './use-list-settings';

export interface CrmFiltersProps {
  tabs: FilterPill<CrmListTab>[];
  tab: CrmListTab;
  onTab: (tab: CrmListTab) => void;
  channel: ChannelChoice;
  onChannel: (channel: ChannelChoice) => void;
  /** The admin's team-now strip, with its person filter. */
  teamStrip: boolean;
  assignee: string | undefined;
  onPerson: (who: string | undefined) => void;
  /** Channel and person back to their defaults. */
  onReset: () => void;
  preview: CrmInboxPreviewRole | undefined;
}

/** The preview choice and the availability switch, each null for who lacks its keys. */
export type ListSettingsView = ReturnType<typeof useListSettings>;
