import { pathKey } from '@ab/client-core';

const all = ['classroom'] as const;

// Every classroom read sits under ['classroom'], so an assistant or recording write reaches them.
// The admin's day of classrooms sits under ['lessons']: every lesson write refreshes it.
export const classroomKeys = {
  all,
  assistants: [...all, 'assistants'] as const,
  student: (studentId: string) => [...all, 'student', studentId] as const,
  mine: (from: string) => [...all, 'mine', from] as const,
  recordings: (kind: string, id: string) => [...all, 'recordings', kind, id] as const,
  recordingStatus: [...all, 'recording-status'] as const,
  adminDay: (from: string) => [...pathKey('/lessons'), 'classrooms', from],
};
