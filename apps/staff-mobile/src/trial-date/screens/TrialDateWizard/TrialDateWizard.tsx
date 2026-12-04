import { ScrollView } from 'react-native';
import { BackButton, ScreenHeader } from '@ab/mobile-kit';
import { TrialDateDone } from '@/trial-date/components/TrialDateDone';
import { ReviewStep } from './ReviewStep';
import { SlotStep } from './SlotStep';
import { TeacherStep } from './TeacherStep';
import type { TrialDateWizardProps } from './TrialDateWizard.types';
import { useTrialDateWizard } from './use-trial-date-wizard';

const STEP_VIEWS = { teacher: TeacherStep, slot: SlotStep, confirm: ReviewStep };

/** The upcoming trial does not count as busy. */
export function TrialDateWizard({ history, title, program, fallback }: TrialDateWizardProps) {
  const w = useTrialDateWizard({ history, fallback });
  const StepView = STEP_VIEWS[w.step];
  return (
    <>
      <ScreenHeader
        title={title}
        subtitle={w.subtitle}
        leading={<BackButton busy={w.book.isPending} onPress={w.back} />}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        {w.book.isSuccess ? (
          <TrialDateDone
            result={w.book.data}
            teacherName={w.draft.teacher?.name ?? ''}
            tz={w.draft.tz}
            onClose={w.leave}
          />
        ) : (
          <StepView wizard={w} history={history} program={program} />
        )}
      </ScrollView>
    </>
  );
}
