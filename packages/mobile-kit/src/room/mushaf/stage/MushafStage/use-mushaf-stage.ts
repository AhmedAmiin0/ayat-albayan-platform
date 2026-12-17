import { useMushafStageState } from '@ab/client-core/mushaf';
import { MUSHAF_FONT_FAMILY } from '@ab/shared/mushaf';
import type { MushafStageProps } from './MushafStage.types';

/** The page state, with the mushaf font's family once it is usable (the system face before). */
export function useMushafStage({ room }: MushafStageProps) {
  const stage = useMushafStageState(room);
  return { ...stage, face: stage.fontReady ? MUSHAF_FONT_FAMILY : undefined };
}
