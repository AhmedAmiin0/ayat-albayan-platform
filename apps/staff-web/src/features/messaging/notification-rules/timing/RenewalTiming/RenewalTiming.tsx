import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import { fillText } from '@/features/messaging/notification-rules/rule-text';
import type { RenewalTimingProps } from './RenewalTiming.types';
import { RENEWAL_SEARCH } from './renewal-group';

/** The renewal row shows renewal_alert_remaining by reference to its values group. */
export function RenewalTiming({ entry, linked }: RenewalTimingProps) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
      <span>
        {fillText(t.notificationRules.timing.renewalRef, { n: entry.timing?.value ?? '' })}
      </span>
      {linked && (
        <Link
          to="/admin/settings/values"
          search={RENEWAL_SEARCH}
          className="inline-flex min-h-11 items-center font-semibold text-lapis underline underline-offset-4 sm:min-h-0"
        >
          {t.notificationRules.timing.renewalLink}
        </Link>
      )}
    </span>
  );
}
