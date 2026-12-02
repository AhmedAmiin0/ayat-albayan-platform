import { createFileRoute } from '@tanstack/react-router';
import { parseValuesSearch, ValuesPage } from '@/features/platform/settings';

/** One group per view (`?group=`), docs/26b §2. */
export const Route = createFileRoute('/admin/settings/values')({
  validateSearch: parseValuesSearch,
  component: ValuesPage,
});
