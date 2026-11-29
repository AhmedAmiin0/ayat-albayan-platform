import type { SalesStudentDetails } from '@ab/shared';

export interface StudentContactProps {
  student: SalesStudentDetails['student'];
  /** The program · the teacher line under the status chip. */
  about: string[];
}
