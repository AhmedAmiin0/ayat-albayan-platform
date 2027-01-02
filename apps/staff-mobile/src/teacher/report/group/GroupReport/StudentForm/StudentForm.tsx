import { View } from 'react-native';
import { ScreenHeader, t } from '@ab/mobile-kit';
import type { StudentFormProps } from './StudentForm.types';
import { formFrame } from './student-form.helpers';

/** One student's form under its heading; hidden it keeps its state. */
export function StudentForm({ name, shown, heading, children }: StudentFormProps) {
  return (
    <View {...formFrame(shown)}>
      <ScreenHeader
        title={t.reports.entryFor.replace('{name}', name)}
        titleRef={shown ? heading : undefined}
        trailing={null}
        connecting={false}
      />
      {children}
    </View>
  );
}
