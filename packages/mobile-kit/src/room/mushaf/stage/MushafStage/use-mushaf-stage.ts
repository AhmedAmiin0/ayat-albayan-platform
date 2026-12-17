import { useMushafStageState, type MushafStageState } from '@ab/client-core/mushaf';
import { MUSHAF_FONT_FAMILY } from '@ab/shared/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import type { PageProblem } from '../PageStatus';
import type { MushafStageProps } from './MushafStage.types';

/** The page file first, then the font: Quran text is never drawn in the system face. */
const problemOf = (stage: MushafStageState): PageProblem | null =>
  [
    { on: stage.failed, message: t.mushaf.failed, retry: stage.retry },
    { on: stage.fontFailed, message: t.mushaf.fontFailed, retry: stage.retryFont },
  ].find((p) => p.on) ?? null;

/** The page state; the text shows only once both the page file and the mushaf font are ready. */
export function useMushafStage({ room }: MushafStageProps) {
  const stage = useMushafStageState(room);
  return {
    ...stage,
    face: MUSHAF_FONT_FAMILY,
    shown: stage.fontReady ? stage.text : undefined,
    problem: problemOf(stage),
  };
}
