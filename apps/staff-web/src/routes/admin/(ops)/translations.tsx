import { createFileRoute } from '@tanstack/react-router';
import { TranslationsPage, translationsUrl } from '@/features/platform/translations';

/** Admin only: overrides any UI text in Arabic or English; `?q=&section=&page=`. */
export const Route = createFileRoute('/admin/(ops)/translations')({
  validateSearch: translationsUrl,
  component: AdminTranslations,
});

function AdminTranslations() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  return (
    <TranslationsPage
      search={search}
      onSearch={(next) => void navigate({ search: next, replace: true })}
    />
  );
}
