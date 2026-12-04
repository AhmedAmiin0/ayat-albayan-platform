import { router } from 'expo-router';
import { useStudentHref } from '@/core/nav/tree-base';

export function useStudentLinks(studentId: string) {
  const to = useStudentHref();
  return {
    openReports: () => router.push(to(`/students/reports/${studentId}`)),
    openLog: () => router.push(to(`/students/${studentId}/attendance`)),
  };
}
