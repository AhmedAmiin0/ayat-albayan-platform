import type { StandInStudent, StandInTeacher } from './stand-in.types';

/**
 * Never a man for a girl (docs/81 §2: fixed, no setting changes it). A student whose gender nobody
 * entered may be a girl, so a man is refused there too.
 */
export const mayTeach = (
  teacher: Pick<StandInTeacher, 'gender'>,
  student: Pick<StandInStudent, 'gender'>,
): boolean => teacher.gender === 'female' || student.gender === 'male';
