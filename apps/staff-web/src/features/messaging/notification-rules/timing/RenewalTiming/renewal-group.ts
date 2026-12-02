import { VALUE_GROUP_IDS, VALUE_GROUPS } from '@ab/settings';

const RENEWAL_GROUP = VALUE_GROUP_IDS.find((g) =>
  (VALUE_GROUPS[g] as readonly string[]).includes('renewal_alert_remaining'),
);

/** The values page search that opens the group holding renewal_alert_remaining. */
export const RENEWAL_SEARCH = RENEWAL_GROUP ? { group: RENEWAL_GROUP } : {};
