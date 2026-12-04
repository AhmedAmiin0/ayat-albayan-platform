import type { ReactNode } from 'react';
import { View } from 'react-native';
import { t, Button } from '@ab/mobile-kit';
import { InvoiceStep } from '@/booking/invoice/InvoiceStep';
import { SlotStep } from '@/booking/trial/components/SlotStep';
import { TeacherStep } from '@/booking/trial/components/TeacherStep';
import type { Step } from '@/booking/trial/lib/steps';
import { MakeupConfirm } from '@/booking/makeup/MakeupConfirm';
import type { MakeupStepsProps } from '@/booking/makeup/MakeupWizard/MakeupWizard.types';

export function MakeupSteps(props: MakeupStepsProps) {
  const { source, draft, filter, onward } = props;
  const views: Partial<Record<Step, ReactNode>> = {
    teacher: (
      <View style={{ gap: 12 }}>
        <Button
          label={t.booking.mobile.keepTeacher.replace('{teacher}', draft.teacher.name)}
          onPress={onward}
        />
        <TeacherStep {...filter} onFilter={props.setFilter} onPick={props.pickTeacher} />
      </View>
    ),
    slot: (
      <SlotStep
        teacherId={draft.teacher.id}
        tz={source.tz}
        durationMin={source.durationMin}
        onPick={props.pickSlot}
      />
    ),
    invoice: (
      <InvoiceStep
        requestId={props.requestId}
        value={draft.invoice}
        onChange={(invoice) => props.patch({ invoice })}
        onNext={onward}
      />
    ),
  };
  const confirm = (
    <MakeupConfirm
      draft={draft}
      busy={props.busy}
      failure={props.failure}
      onSubmit={props.submit}
      onChangeSlot={props.changeSlot}
      onChangeInvoice={() => props.go('invoice')}
    />
  );
  return views[props.step] ?? confirm;
}
