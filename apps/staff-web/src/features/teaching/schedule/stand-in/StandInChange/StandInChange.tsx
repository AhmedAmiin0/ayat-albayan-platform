import { Button, FormAlert, t } from '@ab/web-kit';
import { StandInPicker } from '@/features/teaching/schedule/stand-in/StandInPicker';
import type { StandInChangeProps } from './StandInChange.types';
import { useStandInChange } from './use-stand-in-change';

/** Of a lesson a stand-in holds: whose it is, and the way to give it to somebody else or back. */
export function StandInChange(props: StandInChangeProps) {
  const v = useStandInChange(props);
  if (v.insteadOf === null) return null;
  return (
    <div className="grid justify-items-start gap-2 rounded-md bg-sunk px-3 py-2.5 text-sm">
      <p className="font-semibold">{v.insteadOf}</p>
      {v.changeable && (
        <Button variant="secondary" disabled={v.busy} onClick={v.onOpen}>
          {v.busy ? t.common.saving : t.hr.standIn.change.action}
        </Button>
      )}
      {v.error && <FormAlert>{v.error}</FormAlert>}
      {v.isOpen && (
        <StandInPicker
          row={v.row}
          note={t.hr.standIn.change.savesNow}
          onClose={v.onClose}
          onPick={v.onPick}
        />
      )}
    </div>
  );
}
