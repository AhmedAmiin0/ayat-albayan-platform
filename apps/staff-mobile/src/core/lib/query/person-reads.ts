import { salesStudentFileCalls, studentCalls, teacherCalls } from '@ab/client-core';
import { queryOptions } from '@tanstack/react-query';
import { call, pathKey } from '@ab/mobile-kit';
import { salesKeys, studentKeys } from '@/core/lib/keys';

const students = studentCalls(call);
const teachers = teacherCalls(call);
const salesFile = salesStudentFileCalls(call);

/** GET /students/:id: the quick view, subscribe form, report header and lesson sheet share it. */
export const studentProfileQuery = (id: string) =>
  queryOptions({ queryKey: studentKeys.one(id), queryFn: () => students.get(id) });

/** GET /teachers/:id: the teacher page and the lesson sheet's chat share one cache. */
export const teacherQuery = (id: string) =>
  queryOptions({ queryKey: pathKey(`/teachers/${id}`), queryFn: () => teachers.get(id) });

/** GET /sales/students/:id: the sales student file and the lesson sheet's family chat. */
export const salesStudentQuery = (id: string) =>
  queryOptions({ queryKey: salesKeys.student(id), queryFn: () => salesFile.details(id) });
