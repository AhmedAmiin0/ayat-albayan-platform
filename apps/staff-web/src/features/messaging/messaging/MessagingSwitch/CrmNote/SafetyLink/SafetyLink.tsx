import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';

/** docs/26b §6a 1.2-1.3: the cut-over is marked and unmarked on the safety settings page. */
export function SafetyLink() {
  return (
    <Link
      to="/admin/settings/communications"
      search={{ tab: 'safety' }}
      className="inline-flex min-h-11 items-center text-xs font-semibold text-lapis underline underline-offset-4 sm:min-h-0"
    >
      {t.communicationsHub.crmOpenSafety}
    </Link>
  );
}
