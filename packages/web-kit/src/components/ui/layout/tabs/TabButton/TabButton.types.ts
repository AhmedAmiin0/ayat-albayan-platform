import type { TabOption } from '@ab/web-kit/components/ui/layout/tabs/tabs.types';

export interface TabButtonProps<V extends string> {
  tab: TabOption<V>;
  selected: boolean;
  orientation: 'horizontal' | 'vertical';
  /** The tab's id and, while selected, the panel it controls (tabIds); none without a prefix. */
  ids?: { tab: string; panel: string };
  /** Keeps this tab in view in a sideways strip (keepInStrip). */
  follow: boolean;
  onChange: (value: V) => void;
}
