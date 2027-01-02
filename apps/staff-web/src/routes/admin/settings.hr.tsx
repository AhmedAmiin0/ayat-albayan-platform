import { createFileRoute } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import { HrSettingsPage, parseHrSettingsSearch } from '@/features/people/staff';
import { ModuleHead } from '@/features/platform/settings';

/** /admin/settings/hr: the staff parts, kinds of papers and departments; `?tab=` picks one. */
export const Route = createFileRoute('/admin/settings/hr')({
  validateSearch: parseHrSettingsSearch,
  component: HrSettingsRoute,
});

function HrSettingsRoute() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <HrSettingsPage
      head={<ModuleHead title={t.hr.parts.module.name} />}
      tab={tab ?? 'parts'}
      onTab={(next) => void navigate({ search: { tab: next }, replace: true })}
    />
  );
}
