import { createFileRoute } from '@tanstack/react-router';
import {
  PricingPage,
  pricingTabSearch,
  pricingTabSearchOf,
} from '@/features/finance/pricing/PricingPage';

/** `?tab=` picks the calculator or the prices of every plan. */
export const Route = createFileRoute('/admin/(finance)/pricing')({
  validateSearch: (s: Record<string, unknown>) => pricingTabSearch.parse(s),
  component: PricingRoute,
});

function PricingRoute() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PricingPage
      tab={tab ?? 'calculator'}
      onTab={(next) =>
        void navigate({ search: (prev) => ({ ...prev, ...pricingTabSearchOf(next) }) })
      }
    />
  );
}
