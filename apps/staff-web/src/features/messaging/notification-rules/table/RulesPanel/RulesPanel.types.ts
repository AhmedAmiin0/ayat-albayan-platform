import type { AudienceTab, LineHealthView, NotificationEntryView } from '@ab/shared';

export interface RulesPanelProps {
  tab: AudienceTab;
  rows: readonly NotificationEntryView[];
  lines: readonly LineHealthView[];
  label: string;
  caption: string;
  /** Phone width: name and switch only; a row opens its sheet. */
  phone: boolean;
  onOpen: (key: string) => void;
}
