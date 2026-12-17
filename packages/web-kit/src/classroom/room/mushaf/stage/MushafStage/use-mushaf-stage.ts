import { useMushafStageState } from '@ab/client-core/mushaf';
import type { MushafStageProps } from './MushafStage.types';

/** Ready once the page text is read and the font is settled (loaded, or failed to a fallback). */
export function useMushafStage({ room }: MushafStageProps) {
  const { page, pen, text, ready, failed, retry } = useMushafStageState(room);
  return { page, pen, text, ready, failed, retry };
}
