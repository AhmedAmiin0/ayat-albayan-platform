import { View } from 'react-native';
import { TrialHistoryList } from '@/trial-date/components/TrialHistoryList';
import { TrialTeacherPick } from '@/trial-date/components/TrialTeacherPick';
import type { StepViewProps } from '@/trial-date/screens/TrialDateWizard/TrialDateWizard.types';

/** The trial history, then the teacher to keep or pick (the student's program and preference). */
export function TeacherStep({ wizard: { draft, patch, go }, history, program }: StepViewProps) {
  return (
    <View style={{ gap: 16 }}>
      <TrialHistoryList history={history} />
      <TrialTeacherPick
        current={draft.teacher}
        program={history.program ?? program}
        gender={history.teacher_gender_pref}
        onKeep={() => go('slot')}
        onPick={(teacher) => {
          patch({ teacher, startsAt: null });
          go('slot');
        }}
      />
    </View>
  );
}
