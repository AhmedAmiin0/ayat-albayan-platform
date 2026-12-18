import { usePageBands } from '@ab/client-core/books';
import type { PageBandsProps } from './PageBands.types';

export function usePageBandsLayer({ room, box }: PageBandsProps) {
  return { bands: usePageBands(room.store), box };
}
