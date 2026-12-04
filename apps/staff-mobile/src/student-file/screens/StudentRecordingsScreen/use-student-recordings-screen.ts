import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { usePermissions } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import {
  NO_FILTERS,
  recordingParams,
  utcToday,
  type RecordingFilters,
} from '@/student-file/recordings/recording-filters';
import { useRecordingRow } from '@/student-file/recordings/RecordingRow';
import { useRecordings } from '@/student-file/recordings/recordings-queries';
import { useTeacherChoices } from '@/student-file/recordings/teacher-choices';

export function useStudentRecordingsScreen(admin: boolean) {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const can = usePermissions();
  const [filters, setFilters] = useState<RecordingFilters>(NO_FILTERS);
  const list = useRecordings(id, recordingParams(filters, utcToday()));
  const manage = can('recordings.manage');
  return {
    id,
    readable: can('recordings.read'),
    filters,
    setFilters,
    list,
    teachers: useTeacherChoices(list.items, admin),
    renderItem: useRecordingRow({ studentId: id, manage, admin, freshUrl: list.freshUrl }),
    back: () => backWithin(admin ? `/students/${id}` : '/teacher/students'),
  };
}
