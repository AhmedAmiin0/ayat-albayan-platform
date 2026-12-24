import { FormAlert, QueryState, RouteLeaveGuard, t, Toast } from '@ab/web-kit';
import { AllDecided } from './AllDecided';
import { LeaveHead } from './LeaveHead';
import type { LeaveLessonsProps } from './LeaveLessons.types';
import { LeaveTable } from './LeaveTable';
import { MoveDrawer } from './MoveDrawer';
import { SaveBar } from './SaveBar';
import { SaveReport } from './SaveReport';
import { StandInPicker } from './StandInPicker';
import { useLeaveLessons } from './use-leave-lessons';

/** The page of one leave; the saved report stays when the list below it is empty. */
export function LeaveLessons(props: LeaveLessonsProps) {
  const { sheet, ...v } = useLeaveLessons(props);
  return (
    <>
      {v.summary && <SaveReport summary={v.summary} />}
      <QueryState
        query={v.list}
        rows={5}
        error={v.missing ? <FormAlert>{t.common.notFound}</FormAlert> : undefined}
        isEmpty={v.isEmpty}
        empty={<AllDecided />}
      >
        {(list) => (
          <>
            <LeaveHead timeOffId={props.timeOffId} list={list} />
            <LeaveTable {...v.table} />
            <SaveBar {...v.bar} />
          </>
        )}
      </QueryState>
      {sheet?.kind === 'time' && (
        <MoveDrawer row={sheet.row} onClose={v.closeSheet} onDone={v.onMoved} />
      )}
      {sheet?.kind === 'teacher' && (
        <StandInPicker row={sheet.row} onClose={v.closeSheet} onPick={v.onPerson} />
      )}
      {v.moved && <Toast message={v.moved} onDismiss={v.clearMoved} />}
      <RouteLeaveGuard when={v.leaving} words={t.hr.standIn.web.leave} />
    </>
  );
}
