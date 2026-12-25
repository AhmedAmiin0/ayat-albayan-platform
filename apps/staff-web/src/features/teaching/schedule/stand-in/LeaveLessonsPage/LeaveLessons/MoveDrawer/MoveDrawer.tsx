import { Drawer, t } from '@ab/web-kit';
import { ProposalBox } from '@/features/teaching/schedule/reschedule/proposals/ProposalBox';
import { RescheduleForm } from '@/features/teaching/schedule/reschedule/RescheduleForm';
import type { MoveDrawerProps } from './MoveDrawer.types';
import { useMoveDrawer } from './use-move-drawer';

/** The schedule's own move sheet, which books at once (docs/81 §5.3). */
export function MoveDrawer(props: MoveDrawerProps) {
  const v = useMoveDrawer(props);
  return (
    <Drawer title={v.title} onClose={props.onClose}>
      {v.answering ? (
        <ProposalBox lesson={v.lesson} onDone={props.onDone} onPickOther={v.openSheet} />
      ) : (
        <RescheduleForm
          lesson={v.lesson}
          near={v.near}
          fromLeave={v.fromLeave}
          onBack={v.onBack}
          backLabel={t.common.back}
          onDone={props.onDone}
        />
      )}
    </Drawer>
  );
}
