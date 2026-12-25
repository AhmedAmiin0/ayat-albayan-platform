import { teacherChoice, type TeacherPick } from '@ab/client-core';
import type { SalesFamilyStudent } from '@ab/shared';
import { useState } from 'react';
import { useSalesTeachers } from './use-sales-teachers';

/** Her pick kept per student: teacherChoice gives the pill to mark and the body to send. */
export function useTeacherPick(students: readonly SalesFamilyStudent[], studentId: string) {
  const [pick, setPick] = useState<TeacherPick | null>(null);
  const teachers = useSalesTeachers(studentId).data;
  const setTeacher = (teacherId: string) => setPick({ studentId, teacherId });
  const chosen = teacherChoice(students, { studentId, pick, options: teachers });
  return { setTeacher, teachers, ...chosen };
}
