import { VALUE_GROUP_IDS, VALUE_GROUPS } from '@ab/settings';
import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import { fillText } from '@/features/messaging/notification-rules/rule-text';
import type { RenewalTimingProps } from './RenewalTiming.types';

const tm = t.notificationRules.timing;

const RENEWAL_GROUP = VALUE_GROUP_IDS.find((g) =>
  (VALUE_GROUPS[g] as readonly string[]).includes('renewal_alert_remaining'),
);

/** The renewal row shows renewal_alert_remaining by reference to its values group. */
export function RenewalTiming({ entry, linked }: RenewalTimingProps) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
      <span>{fillText(tm.renewalRef, { n: entry.timing?.value ?? '' })}</span>
      {linked && (
        <Link
          to="/admin/settings/values"
          search={RENEWAL_GROUP ? { group: RENEWAL_GROUP } : {}}
          className="inline-flex min-h-11 items-center font-semibold text-lapis underline underline-offset-4 sm:min-h-0"
        >
          {tm.renewalLink}
        </Link>
      )}
    </span>
  );
}
