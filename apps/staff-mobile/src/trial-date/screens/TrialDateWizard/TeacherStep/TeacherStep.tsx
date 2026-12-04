import { View } from 'react-native';
import { TrialHistoryList } from '@/trial-date/components/TrialHistoryList';
import { TrialTeacherPick } from '@/trial-date/components/TrialTeacherPick';
import type { StepViewProps } from '@/trial-date/screens/TrialDateWizard/TrialDateWizard.types';

/** The trial history, then the teacher to keep or pick (the student's program and preference). */
export function TeacherStep({ wizard: w, history, program }: StepViewProps) {
  return (
    <View style={{ gap: 16 }}>
      <TrialHistoryList history={history} />
      <TrialTeacherPick
        current={w.draft.teacher}
        program={history.program ?? program}
        gender={history.teacher_gender_pref}
        onKeep={w.keepTeacher}
        onPick={w.pickTeacher}
      />
    </View>
  );
}
