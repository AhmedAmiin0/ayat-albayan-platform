import { correctionTargets, type CorrectTo } from '@ab/schedule';
import { usePermissions, useNow } from '@ab/mobile-kit';
import type { RowCorrectionProps } from './RowCorrection.types';

export function useRowCorrection({ lesson, action }: RowCorrectionProps) {
  const now = useNow();
  const staff = usePermissions()('lessons.write');
  const auto = lesson.auto_held === true;
  const targets = staff ? correctionTargets({ ...lesson, auto }, now) : [];
  const onCorrect = (to: CorrectTo) => action.correct(lesson.id, to);
  return { targets, onCorrect };
}
