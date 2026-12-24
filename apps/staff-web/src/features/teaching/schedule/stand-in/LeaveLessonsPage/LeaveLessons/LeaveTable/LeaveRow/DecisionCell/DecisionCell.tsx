import { LEAVE_CHOICES } from '@ab/shared';
import { FormAlert, SegmentedControl, t } from '@ab/web-kit';
import type { CellProps } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveTable/LeaveRow/LeaveRow.types';
import { RowSending } from './RowSending';

const S = t.hr.standIn;
const OPTIONS = LEAVE_CHOICES.map((value) => ({ value, label: S.choices[value] }));

/**
 * The four choices with who is told under them; a sent row shows its own answer. The choices wrap
 * in a narrow table: the last one must not hide behind a sideways scroll.
 */
export function DecisionCell({ state, outcome, names, actions }: CellProps) {
  if (outcome && outcome.state !== 'failed') return <RowSending state={outcome.state} />;
  const label = S.web.decisionOf.replace('{student}', names.student).replace('{when}', names.when);
  return (
    <div className="grid max-w-md justify-items-start gap-1.5 sm:min-w-52">
      <SegmentedControl
        label={label}
        options={OPTIONS}
        value={state.choice}
        onChange={(choice) => actions.onChoose(state.row, choice)}
        className="flex-wrap"
      />
      <p className="text-xs text-ink-2">{S.told[state.choice]}</p>
      {outcome && <FormAlert>{outcome.reason}</FormAlert>}
    </div>
  );
}
