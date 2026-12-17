import { useChildRecordings } from '@ab/web-kit/portal/recordings/use-recordings';
import type { Props } from './RecordingsPanel.types';

export function useRecordingsPanel({ student }: Pick<Props, 'student'>) {
  return { query: useChildRecordings(student.id) };
}
