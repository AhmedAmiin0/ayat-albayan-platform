import { ParamRedirect } from '@/core/nav/ParamRedirect';

/** The old attendance log now lives in the student file's lessons (docs/47). */
export default function TeacherAttendanceRedirect() {
  return <ParamRedirect base="/teacher/students" param="id" />;
}
