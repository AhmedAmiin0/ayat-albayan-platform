import { QueryState, RouteLeaveGuard, t, Toast } from '@ab/web-kit';
import { AllDecided } from './AllDecided';
import { LeaveGone } from './LeaveGone';
import { LeaveHead } from './LeaveHead';
import type { LeaveLessonsProps } from './LeaveLessons.types';
import { LeaveTable } from './LeaveTable';
import { MoveDrawer } from './MoveDrawer';
import { SaveBar } from './SaveBar';
import { SaveReport } from './SaveReport';
import { StandInPicker } from '@/features/teaching/schedule/stand-in/StandInPicker';
import { useLeaveLessons } from './use-leave-lessons';

/** The page of one leave; the saved report stays when the list below it is empty. */
export function LeaveLessons(props: LeaveLessonsProps) {
  const { sheet, sheets, ...v } = useLeaveLessons(props);
  return (
    <>
      <SaveReport {...v.report} />
      {v.missing ? (
        <LeaveGone />
      ) : (
        <QueryState query={v.list} rows={5} isEmpty={v.isEmpty} empty={<AllDecided />}>
          {(list) => (
            <>
              <LeaveHead timeOffId={props.timeOffId} list={list} />
              <LeaveTable {...v.table} />
              <SaveBar {...v.bar} />
            </>
          )}
        </QueryState>
      )}
      {sheet?.kind === 'time' && (
        <MoveDrawer
          row={sheet.row}
          timeOffId={props.timeOffId}
          onClose={sheets.close}
          onDone={sheets.onMoved}
          onRefused={sheets.onRefused}
          onUntold={sheets.onUntold}
        />
      )}
      {sheet?.kind === 'teacher' && (
        <StandInPicker row={sheet.row} onClose={sheets.close} onPick={sheets.onPerson} />
      )}
      {sheets.moved && <Toast message={sheets.moved} onDismiss={sheets.clearMoved} />}
      <RouteLeaveGuard when={v.leaving} words={t.hr.standIn.web.leave} />
    </>
  );
}
