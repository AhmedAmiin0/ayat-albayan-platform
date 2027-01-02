import { View } from 'react-native';
import type { StudentFormProps } from './StudentForm.types';
import { formFrame } from './student-form.helpers';

/** One student's form; hidden it keeps its state. */
export function StudentForm({ shown, children }: StudentFormProps) {
  return <View {...formFrame(shown)}>{children}</View>;
}
