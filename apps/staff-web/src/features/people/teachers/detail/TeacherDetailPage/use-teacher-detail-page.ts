import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { teacherQuery } from '@/features/people/teachers/api';
import type { TeacherDetailPageProps } from './TeacherDetailPage.types';
import { teacherTabs } from './teacher-tabs';

export function useTeacherDetailPage({ teacherId }: TeacherDetailPageProps) {
  const teacher = useQuery(teacherQuery(teacherId));
  const [editing, setEditing] = useState(false);
  return {
    teacher,
    tabs: teacherTabs(),
    editing,
    edit: () => setEditing(true),
    close: () => setEditing(false),
  };
}
