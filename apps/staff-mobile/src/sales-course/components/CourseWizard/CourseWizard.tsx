import type { ComponentType } from 'react';
import { ScrollView } from 'react-native';
import { t, BackButton, ScreenHeader } from '@ab/mobile-kit';
import { Note } from '@/more';
import { CourseStarts } from '@/sales-course/components/CourseStarts';
import type { CourseStep } from '@/sales-course/lib/course-steps';
import { ConfirmStep } from './ConfirmStep';
import { OpeningStep } from './OpeningStep';
import { ResultStep } from './ResultStep';
import { SlotStep } from './SlotStep';
import type { CourseWizardProps, StepViewProps } from './CourseWizard.types';
import { useCourseWizard } from './use-course-wizard';

const STEP_VIEWS: Readonly<Record<CourseStep, ComponentType<StepViewProps>>> = {
  continue: OpeningStep,
  teacher: OpeningStep,
  slot: SlotStep,
  confirm: ConfirmStep,
};

/** A booked course shows its result; until then the current step. */
export function CourseWizard(props: CourseWizardProps) {
  const w = useCourseWizard(props);
  const Body = w.book.isSuccess && w.body ? ResultStep : STEP_VIEWS[w.step];
  return (
    <>
      <ScreenHeader
        title={t.booking.courseDays}
        subtitle={w.subtitle}
        leading={<BackButton busy={w.book.isPending} onPress={w.back} />}
      />
      <CourseStarts subscription={props.view.subscription} />
      {props.view.hold ? <Note>{t.courseDraft.held}</Note> : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 16, paddingBottom: 32 }}>
        <Body {...props} wizard={w} />
      </ScrollView>
    </>
  );
}
