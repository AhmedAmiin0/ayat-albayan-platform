import { useLocalSearchParams, useNavigation } from 'expo-router';
import type { StudentFilters } from '@/students/list/student-filters';
import type { RouteFilters } from './route-filters.types';
import { routeFiltersSchema } from './route-filters.schemas';

/**
 * The tab's list stays mounted, so its filters live in its own route: a link from another page
 * (`/students?woman=needed`) replaces the filters that were set before, every time it is opened.
 */
export function useRouteFilters(): RouteFilters {
  const navigation = useNavigation<{ setParams: (next: StudentFilters) => void }>();
  return {
    filters: routeFiltersSchema.parse(useLocalSearchParams()),
    setFilters: (next) => navigation.setParams(next),
  };
}
