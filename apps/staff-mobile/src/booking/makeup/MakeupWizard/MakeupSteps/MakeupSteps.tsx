import { View } from 'react-native';
import { t, Button } from '@ab/mobile-kit';
import { InvoiceStep } from '@/booking/invoice/InvoiceStep';
import { SlotStep } from '@/booking/trial/components/SlotStep';
import { TeacherStep } from '@/booking/trial/components/TeacherStep';
import { MakeupConfirm } from '@/booking/makeup/MakeupConfirm';
import type { MakeupStepsProps } from '@/booking/makeup/MakeupWizard/MakeupWizard.types';

/** A makeup's steps are teacher, slot, invoice, then confirm (stepsFor('makeup')). */
export function MakeupSteps(props: MakeupStepsProps) {
  const { source, draft, step, onward } = props;
  return (
    <>
      {step === 'teacher' ? (
        <View style={{ gap: 12 }}>
          <Button
            label={t.booking.mobile.keepTeacher.replace('{teacher}', draft.teacher.name)}
            onPress={onward}
          />
          <TeacherStep {...props.filter} onFilter={props.setFilter} onPick={props.pickTeacher} />
        </View>
      ) : null}
      {step === 'slot' ? (
        <SlotStep
          teacherId={draft.teacher.id}
          tz={source.tz}
          durationMin={source.durationMin}
          onPick={props.pickSlot}
        />
      ) : null}
      {step === 'invoice' ? (
        <InvoiceStep
          requestId={props.requestId}
          value={draft.invoice}
          onChange={(invoice) => props.patch({ invoice })}
          onNext={onward}
        />
      ) : null}
      {step === 'confirm' ? (
        <MakeupConfirm
          draft={draft}
          busy={props.busy}
          failure={props.failure}
          onSubmit={props.submit}
          onChangeSlot={props.changeSlot}
          onChangeInvoice={() => props.go('invoice')}
        />
      ) : null}
    </>
  );
}
