import { t } from '@ab/mobile-kit';
import { ReadWait } from '@/core/ui/feedback/ReadWait';
import { RefreshPage } from '@/core/ui/layout/RefreshPage';
import { LeaveDecisions } from './LeaveDecisions';
import { useLeaveScreen } from './use-leave-screen';

/** The lessons inside one leave, decided one after the other. */
export function LeaveScreen() {
  const s = useLeaveScreen();
  return (
    <RefreshPage
      ref={s.bodyRef}
      title={t.hr.phone.lessons.one}
      subtitle={s.subtitle}
      onBack={s.back}
      busy={s.saving}
      refreshing={s.pull.refreshing}
      onRefresh={s.pull.onRefresh}
    >
      {s.state === null ? (
        <LeaveDecisions
          key={s.timeOffId}
          timeOffId={s.timeOffId}
          rows={s.rows}
          listAt={s.listAt}
          onStep={s.toTop}
        />
      ) : (
        <ReadWait
          state={s.state}
          off={t.hr.phone.lessons.off}
          missing={t.hr.phone.lessons.gone}
          onRetry={s.retry}
        />
      )}
    </RefreshPage>
  );
}
