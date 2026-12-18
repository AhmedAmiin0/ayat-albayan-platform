import type { ChannelChoice, CrmListTab } from '@ab/client-core';
import type { CrmInboxPreviewRole } from '@ab/shared';
import type { FilterPill } from '@ab/mobile-kit';

export interface CrmFiltersProps {
  tabs: FilterPill<CrmListTab>[];
  tab: CrmListTab;
  onTab: (tab: CrmListTab) => void;
  channel: ChannelChoice;
  onChannel: (channel: ChannelChoice) => void;
  /** The admin's «الفريق الآن» strip, with its person filter. */
  teamStrip: boolean;
  assignee: string | undefined;
  onPerson: (who: string | undefined) => void;
  preview: CrmInboxPreviewRole | undefined;
}
