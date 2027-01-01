import type { GenderRuleView, SettingMeta } from '@ab/settings';

/** The rule's last change, as the page's other rows carry theirs. */
export const changeMeta = ({ changed }: GenderRuleView): SettingMeta | undefined =>
  changed ? { updatedAt: changed.at, updatedBy: null, updatedByName: changed.by } : undefined;
