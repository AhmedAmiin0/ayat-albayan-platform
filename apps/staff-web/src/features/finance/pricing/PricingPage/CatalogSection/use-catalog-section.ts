import { useQuery } from '@tanstack/react-query';
import { catalogQuery, type Selection } from '@/features/finance/pricing/api';

export function useCatalogSection({ asked }: { asked: Selection }) {
  return useQuery(catalogQuery(asked));
}
