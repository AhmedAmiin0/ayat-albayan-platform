import { usePageBands as useBandsOnScreen } from '@ab/client-core/books';
import type { PageBandsProps } from './PageBands.types';

export function usePageBands({ room, box }: PageBandsProps) {
  return { bands: useBandsOnScreen(room.store), box };
}
