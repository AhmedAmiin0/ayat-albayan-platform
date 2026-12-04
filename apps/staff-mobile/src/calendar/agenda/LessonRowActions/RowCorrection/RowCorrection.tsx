import { CorrectOutcome } from '@/teaching';
import type { RowCorrectionProps } from './RowCorrection.types';
import { useRowCorrection } from './use-row-correction';

/** Nothing when no correction applies. */
export function RowCorrection(props: RowCorrectionProps) {
  const { targets, onCorrect } = useRowCorrection(props);
  if (targets.length === 0) return null;
  return <CorrectOutcome targets={targets} onCorrect={onCorrect} busy={props.busy} />;
}
