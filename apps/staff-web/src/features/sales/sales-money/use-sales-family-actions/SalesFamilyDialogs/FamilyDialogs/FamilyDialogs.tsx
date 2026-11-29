import type { SalesFamilyStudent } from '@ab/shared';
import { Toast } from '@ab/web-kit';
import { LinkFamilyDialog } from '@/features/messaging/inbox';
import { ChildChoiceDialog } from '@/features/sales/sales-money/ChildChoiceDialog';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
import type { SalesFamilyDialogsProps } from '@/features/sales/sales-money/use-sales-family-actions/use-sales-family-actions.types';

/** The money flow, the child picker, the family link and its toast. */
export function FamilyDialogs({
  state,
  thread,
  students,
  canSend,
  chosen,
}: SalesFamilyDialogsProps) {
  const pickChild = (s: SalesFamilyStudent) => {
    state.setChoosing(null);
    chosen?.open(s);
  };
  return (
    <>
      {state.opened && (
        <SalesMoneyFlow
          {...state.opened}
          students={students}
          phone={thread.phone_e164}
          canSend={canSend}
          onClose={() => state.setOpened(null)}
        />
      )}
      {chosen && (
        <ChildChoiceDialog
          title={chosen.title}
          students={chosen.list}
          onPick={pickChild}
          onClose={() => state.setChoosing(null)}
        />
      )}
      {state.linkingFamily && (
        <LinkFamilyDialog
          leadId={state.linkingFamily}
          phone={thread.phone_e164}
          onClose={() => state.setLinkingFamily(null)}
          onDone={state.linkDone}
        />
      )}
      {state.linked && <Toast message={state.linked} onDismiss={() => state.setLinked(null)} />}
    </>
  );
}
