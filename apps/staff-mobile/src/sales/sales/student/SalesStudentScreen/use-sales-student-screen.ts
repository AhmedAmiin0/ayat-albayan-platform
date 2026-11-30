import { useLocalSearchParams } from 'expo-router';
import { useHolds } from '@ab/mobile-kit';
import { useSalesStudent } from '@/sales/sales/student/student-api';
import { viewOf } from './sales-student-view';

export function useSalesStudentScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const student = useSalesStudent(id);
  // sales.renew_any: the money action of ANY student, not only hers.
  const renewsAny = useHolds('sales.renew_any');
  const view = student.data ? viewOf(student.data, renewsAny) : null;
  return { student, view };
}
