import { RegistrationCheckDialog } from '@/features/sales/sales';
import { TrialDateDialog } from '@/features/teaching/booking';
import { SalesRegisterDialog } from '@/features/messaging/inbox';
import { SalesCourseDialog } from '@/features/sales/sales-money/course/SalesCourseDialog';
import type { SalesFamilyDialogsProps } from '@/features/sales/sales-money/use-sales-family-actions/use-sales-family-actions.types';
import { FamilyDialogs } from './FamilyDialogs';

/** Same shape for lead and family, else the open registration dialog re-mounts (journey 7). */
export function SalesFamilyDialogs(props: SalesFamilyDialogsProps) {
  const { state, thread } = props;
  return (
    <>
      {state.registering && (
        <SalesRegisterDialog
          thread={state.registering}
          onClose={() => state.setRegistering(null)}
        />
      )}
      {state.checking && (
        <RegistrationCheckDialog
          phone={thread.phone_e164}
          onClose={() => state.setChecking(false)}
        />
      )}
      {state.course && (
        <SalesCourseDialog studentId={state.course} onClose={() => state.setCourse(null)} />
      )}
      {state.trialFor && (
        <TrialDateDialog
          mode="sales"
          student={state.trialFor}
          onClose={() => state.setTrialFor(null)}
        />
      )}
      <FamilyDialogs {...props} />
    </>
  );
}
