import { FormAlert, SegmentedControl, t } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { DECISION_OPTIONS, decisionLabel } from './decision-cell.helpers';
import { RowSending } from './RowSending';

/**
 * The four choices with who is told under them; a sent row shows its own answer. The choices wrap
 * in a narrow table: the last one must not hide behind a sideways scroll.
 */
export function DecisionCell({ state, outcome, names, actions }: CellProps) {
  if (outcome && outcome.state !== 'failed') return <RowSending state={outcome.state} />;
  return (
    <div className="grid max-w-md justify-items-start gap-1.5 sm:min-w-52">
      <SegmentedControl
        label={decisionLabel(names)}
        options={DECISION_OPTIONS}
        value={state.choice}
        onChange={(choice) => actions.onChoose(state.row, choice)}
        className="flex-wrap"
      />
      <p className="text-xs text-ink-2">{t.hr.standIn.told[state.choice]}</p>
      {outcome && <FormAlert>{outcome.reason}</FormAlert>}
    </div>
  );
}
