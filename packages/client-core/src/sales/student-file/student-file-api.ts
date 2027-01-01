import { salesStudentFileRoutes, studentAttendanceRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import { WITH_STAND_IN } from './with-stand-in';
import type { SalesStudentFileCalls, StudentAttendanceCalls } from './student-file-api.types';

/** A student's file as any salesperson reads it, on one api client. */
export function salesStudentFileCalls(call: Call): SalesStudentFileCalls {
  return {
    details: (studentId) =>
      call({ route: salesStudentFileRoutes.details, params: { id: studentId } }),
    reportPdf: ({ studentId, reportId }) =>
      call({ route: salesStudentFileRoutes.reportPdf, params: { id: studentId, reportId } }),
    attendance: ({ studentId, month }) =>
      call({
        route: salesStudentFileRoutes.attendance,
        params: { id: studentId },
        query: { month, ...WITH_STAND_IN },
      }),
  };
}

/** The admin's attendance log on the student file, on one api client. */
export function studentAttendanceCalls(call: Call): StudentAttendanceCalls {
  return {
    table: ({ studentId, month }) =>
      call({
        route: studentAttendanceRoutes.table,
        params: { id: studentId },
        query: { month, ...WITH_STAND_IN },
      }),
  };
}
