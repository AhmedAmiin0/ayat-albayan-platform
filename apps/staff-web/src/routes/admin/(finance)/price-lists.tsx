import { createFileRoute } from '@tanstack/react-router';
import { PriceVersionsPage } from '@/features/finance/price-versions';

/** Needs pricing.manage; the /admin layout checks it before loading (docs/71 Part 4). */
export const Route = createFileRoute('/admin/(finance)/price-lists')({
  component: PriceVersionsPage,
});
