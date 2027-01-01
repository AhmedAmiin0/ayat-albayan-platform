import { teacherChoice, type TeacherPick } from '@ab/client-core';
import type { SalesFamilyStudent } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { salesTeachersQuery } from '@/features/sales/sales-money/api';

/**
 * The teacher to show and the body to send: her pick for this child, else the trial's teacher
 * (students.teacher_id), from whom the chat opens after subscribing.
 */
export function useTeacherPick(students: readonly SalesFamilyStudent[], studentId: string) {
  const [pick, setPick] = useState<TeacherPick | null>(null);
  const teachers = useQuery({ ...salesTeachersQuery(studentId), enabled: studentId !== '' }).data;
  return {
    ...teacherChoice(students, { studentId, pick, options: teachers }),
    teachers,
    setTeacher: (teacherId: string) => setPick({ studentId, teacherId }),
  };
}
