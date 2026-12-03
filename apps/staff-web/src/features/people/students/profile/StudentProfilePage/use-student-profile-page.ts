import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { usePermissions } from '@/features/people/auth';
import { studentQuery } from '@/features/people/students/api';
import type { StudentProfilePageProps } from './StudentProfilePage.types';
import { shownTab, studentTabs } from './student-tabs';

export function useStudentProfilePage({ studentId, tab }: StudentProfilePageProps) {
  const query = useQuery(studentQuery(studentId));
  const [editGuardian, setEditGuardian] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Converting to a guardian removed this student row, so the file is gone.
  const [removed, setRemoved] = useState<string | null>(null);
  const { can } = usePermissions();
  const tabs = studentTabs(can('student_channels.monitor'));
  return {
    query,
    retry: () => void query.refetch(),
    tabs,
    tab: shownTab(tab, tabs),
    canWrite: can('students.write'),
    editGuardian,
    openGuardian: () => setEditGuardian(true),
    closeGuardian: () => setEditGuardian(false),
    guardianDone: (text: string) => {
      setEditGuardian(false);
      setNotice(text);
    },
    notice,
    dismiss: () => setNotice(null),
    removed,
    setRemoved,
  };
}
