import type { FilterPill } from '@ab/mobile-kit';

/** One labelled group of choices that sets one value. */
export interface PillGroup {
  key: string;
  label: string;
  items: readonly FilterPill<string>[];
  value: string;
  onChange: (value: string) => void;
}

export interface PillGroupsProps {
  groups: readonly PillGroup[];
}
