import type { GroupNavProps } from '@/features/platform/settings/values/GroupNav';

export interface ValuesNavProps extends GroupNavProps {
  /** Below the shell width the groups are chips above the table, not a side list. */
  chips: boolean;
}
