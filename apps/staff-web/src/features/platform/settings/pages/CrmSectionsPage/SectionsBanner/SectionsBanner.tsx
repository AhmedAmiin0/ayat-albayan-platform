import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import { sectionsSummary } from '@/features/platform/settings/pages/CrmSectionsPage/crm-sections-text';
import type { SectionsBannerProps } from './SectionsBanner.types';

/** How many sections are on, and where each role's rights are set (the Roles page). */
export function SectionsBanner({ view }: SectionsBannerProps) {
  return (
    <p role="status" className="rounded-md bg-ok-soft px-3.5 py-2.5 text-sm text-ink">
      {sectionsSummary(view)} · {t.crmSections.rolesNote}{' '}
      <Link
        to="/admin/roles"
        className="font-semibold text-lapis underline underline-offset-4 hover:no-underline"
      >
        {t.crmSections.rolesLink}
      </Link>
      .
    </p>
  );
}
