import { FormAlert, SegmentedControl } from '@ab/web-kit';
import { toldText } from '@/features/teaching/schedule/stand-in/decisions';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { isSent } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/row-outcome';
import { decisionLabel, optionsOf } from './decision-cell.helpers';
import { RowSending } from './RowSending';

/**
 * The choices with who is told under them; a sent row shows its own answer. The choices wrap
 * in a narrow table: the last one must not hide behind a sideways scroll.
 */
export function DecisionCell({ state, outcome, names, actions }: CellProps) {
  if (isSent(outcome)) return <RowSending state={outcome.state} />;
  const told = toldText(state);
  return (
    <div className="grid max-w-md justify-items-start gap-1.5 sm:min-w-52">
      <SegmentedControl
        label={decisionLabel(names)}
        options={optionsOf(state.row)}
        value={state.choice}
        onChange={(choice) => actions.onChoose(state.row, choice)}
        className="flex-wrap"
      />
      {told && <p className="text-xs text-ink-2">{told}</p>}
      {outcome && <FormAlert>{outcome.reason}</FormAlert>}
    </div>
  );
}
